// ---------- 유틸 ----------
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function tpl(id) {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Template not found: ${id}`);
  return node.content.cloneNode(true);
}

function setScreen(content) {
  const screen = $("#screen");
  while (screen.firstChild) screen.removeChild(screen.firstChild);
  screen.appendChild(content);
  applyI18n(screen);  // data-i18n / data-i18n-html 정적 텍스트 현재 언어로 채움
}

function clearChildren(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") node.className = v;
    else if (k === "dataset") Object.assign(node.dataset, v);
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "text") node.textContent = v;
    else node.setAttribute(k, v);
  }
  for (const c of children) {
    if (c == null) continue;
    node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
  }
  return node;
}

function showError(msg) {
  const node = tpl("tpl-error");
  node.querySelector("#error-text").textContent = msg;
  setScreen(node);
}

function urlParams() {
  const p = new URLSearchParams(window.location.search);
  return { pid: p.get("pid"), arm: p.get("arm") };
}

async function loadJson(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to load ${path}: ${res.status}`);
  return res.json();
}

// ---------- 실험 본체 ----------
class Experiment {
  constructor() {
    this.params = urlParams();
    this.session = {
      participant_id: this.params.pid,
      arm: this.params.arm,
      arm_label: CONFIG.arms[this.params.arm],
      started_at_ms: Date.now(),
      started_at_iso: new Date().toISOString(),
      version: CONFIG.version,
      lang_initial: STATE.lang,
    };
    this.preSurvey = {};
    this.postSurvey = {};
    this.trials = [];
    this.currentBlock = null;
    this.currentTrialIdx = 0;
    this.lastTrust = null;
    this.lastExpectedAccuracy = null;  // PRD §4.3 — intervention trigger 입력값
    this.uploadResults = [];
    this.pendingTrialStartTs = null;  // 직전 "trial 진입" 버튼 클릭 시각 — 다음 runTrial에서 trial 객체로 옮김
  }

  validateParams() {
    if (!this.params.pid) {
      throw new Error(t("err_no_pid"));
    }
    if (!this.params.arm || !CONFIG.arms[this.params.arm]) {
      throw new Error(t("err_bad_arm", { arm: this.params.arm ?? t("err_arm_none") }));
    }
  }

  async load() {
    [this.stimuli, this.schedule, this.explanations, this.surveys] = await Promise.all([
      loadJson("data/stimuli.json"),
      loadJson("data/schedule.json"),
      loadJson("data/explanations.json"),
      loadJson("data/surveys.json"),
    ]);
    this.stimuliByIdx = {};
    for (const s of this.stimuli.stimuli) this.stimuliByIdx[s.stim_idx] = s;
  }

  updateMetaBar() {
    $("#meta-info").textContent = `${this.session.participant_id} · ${this.session.arm_label}`;
  }

  // ---------- 언어 토글 (좌측 상단) ----------
  initLangToggle() {
    const box = $("#lang-toggle");
    if (!box) return;
    const refresh = () => {
      $$(".lang-btn", box).forEach((b) => b.classList.toggle("active", b.dataset.lang === STATE.lang));
    };
    $$(".lang-btn", box).forEach((b) => {
      b.addEventListener("click", () => {
        if (b.dataset.lang === STATE.lang) return;  // 이미 선택된 언어면 무시 (실수 방지)
        setLang(b.dataset.lang);
        refresh();
        applyI18n(document);     // topbar brand 등 정적 텍스트 갱신
        this.updateMetaBar();
        if (this.rerender) this.rerender();  // 현재 화면 다시 그리기
      });
    });
    refresh();
  }

  // ---------- 화면 라우팅 ----------
  showConsent() {
    this.rerender = () => this.showConsent();
    setScreen(tpl("tpl-consent"));
    $("#consent-next").addEventListener("click", () => this.showPreSurvey());
  }

  showPreSurvey() {
    this.rerender = () => this.showPreSurvey();
    setScreen(tpl("tpl-pre-survey"));
    const form = $("#pre-survey-form");
    this.renderSurveyItems(form, this.surveys.pre);
    $("#pre-survey-next").addEventListener("click", () => {
      const ans = this.collectSurvey(form, this.surveys.pre);
      if (ans === null) return;
      this.preSurvey = ans;
      this.showIntroPreTrials();
    });
  }

  showIntroPreTrials() {
    this.rerender = () => this.showIntroPreTrials();
    setScreen(tpl("tpl-intro-pre-trials"));
    $("#intro-pre-next").addEventListener("click", () => {
      this.pendingTrialStartTs = Date.now();  // '연습 문제 시작' 클릭 시각
      this.startBlock("pre");
    });
  }

  showIntroMainTrials() {
    this.rerender = () => this.showIntroMainTrials();
    setScreen(tpl("tpl-intro-main-trials"));
    $("#intro-main-next").addEventListener("click", () => {
      this.pendingTrialStartTs = Date.now();  // '본 실험 시작' 클릭 시각
      this.startBlock("main");
    });
  }

  showPostSurvey() {
    this.rerender = () => this.showPostSurvey();
    setScreen(tpl("tpl-post-survey"));
    const form = $("#post-survey-form");
    this.renderSurveyItems(form, this.surveys.post);
    $("#post-survey-next").addEventListener("click", () => {
      const ans = this.collectSurvey(form, this.surveys.post);
      if (ans === null) return;
      this.postSurvey = ans;
      this.finishSession();
    });
  }

  // ---------- 설문 ----------
  renderSurveyItems(form, items) {
    for (const item of items) {
      const wrap = el("div", { class: "survey-item", dataset: { id: item.id } });
      wrap.appendChild(el("div", { class: "q-label", text: L(item.question) }));

      if (item.type === "radio") {
        const group = el("div", { class: "survey-radio-group" });
        item.options.forEach((opt, i) => {
          const inp = el("input", { type: "radio", name: item.id, value: String(i) });
          group.appendChild(el("label", {}, [inp, el("span", { text: L(opt) })]));
        });
        wrap.appendChild(group);
      } else if (item.type === "text") {
        wrap.appendChild(el("input", { type: "text", name: item.id, placeholder: L(item.placeholder) || "" }));
      } else if (item.type === "number") {
        const input = el("input", {
          type: "number",
          name: item.id,
          placeholder: L(item.placeholder) || "",
          min: String(item.min ?? 0),
          max: String(item.max ?? 100),
          step: String(item.step ?? 1),
        });
        wrap.appendChild(input);
        if (item.unit) wrap.appendChild(el("span", { class: "input-unit", text: item.unit }));
      } else if (item.type === "textarea") {
        wrap.appendChild(el("textarea", { name: item.id, placeholder: L(item.placeholder) || "" }));
      } else if (item.type === "likert") {
        const lk = el("div", { class: "likert" });
        for (let v = item.scale_min; v <= item.scale_max; v++) {
          const cell = el("div", { class: "likert-item", dataset: { value: String(v) }, text: String(v) });
          cell.addEventListener("click", () => {
            $$(".likert-item", lk).forEach((c) => c.classList.remove("selected"));
            cell.classList.add("selected");
            wrap.dataset.value = String(v);
          });
          lk.appendChild(cell);
        }
        wrap.appendChild(lk);
        wrap.appendChild(el("div", { class: "likert-labels" }, [
          el("span", { text: L(item.label_min) }),
          el("span", { text: L(item.label_max) }),
        ]));
      }
      form.appendChild(wrap);
    }
  }

  collectSurvey(form, items) {
    const out = {};
    for (const item of items) {
      const wrap = $(`[data-id="${item.id}"]`, form);
      if (item.type === "radio") {
        const sel = $(`input[name="${item.id}"]:checked`, wrap);
        if (!sel) { alert(t("alert_survey_required", { q: L(item.question) })); return null; }
        out[item.id] = { index: Number(sel.value), text: EN(item.options[Number(sel.value)]) };
      } else if (item.type === "text") {
        const v = $(`input[name="${item.id}"]`, wrap).value.trim();
        if (!v) { alert(t("alert_survey_required", { q: L(item.question) })); return null; }
        out[item.id] = v;
      } else if (item.type === "number") {
        const raw = $(`input[name="${item.id}"]`, wrap).value.trim();
        if (raw === "") { alert(t("alert_survey_required", { q: L(item.question) })); return null; }
        const num = Number(raw);
        const lo = item.min ?? 0;
        const hi = item.max ?? 100;
        if (!Number.isFinite(num) || num < lo || num > hi) {
          alert(t("alert_survey_range", { q: L(item.question), lo, hi })); return null;
        }
        out[item.id] = num;
      } else if (item.type === "textarea") {
        const v = $(`textarea[name="${item.id}"]`, wrap).value.trim();
        if (!v && (item.id === "ui_perception" || item.id === "trust_change")) {
          alert(t("alert_survey_required", { q: L(item.question) })); return null;
        }
        out[item.id] = v;
      } else if (item.type === "likert") {
        const v = wrap.dataset.value;
        if (!v) { alert(t("alert_survey_required", { q: L(item.question) })); return null; }
        out[item.id] = Number(v);
      }
    }
    return out;
  }

  // ---------- Trial 블록 ----------
  startBlock(block) {
    this.currentBlock = block;
    this.currentTrialIdx = 0;
    this.runTrial();
  }

  finishBlock() {
    if (this.currentBlock === "pre") this.showIntroMainTrials();
    else this.showPostSurvey();
  }

  currentScheduleEntry() {
    const list = this.currentBlock === "pre" ? this.schedule.pre : this.schedule.main;
    return list[this.currentTrialIdx];
  }

  totalInBlock() {
    return this.currentBlock === "pre" ? this.schedule.pre.length : this.schedule.main.length;
  }

  // ---------- Trial state machine ----------
  runTrial() {
    this.rerender = () => this.runTrial();  // 언어 토글 시 현재 문항 다시 그림
    setScreen(tpl("tpl-trial"));
    const entry = this.currentScheduleEntry();
    const stim = this.stimuliByIdx[entry.stim_idx];
    if (!stim) { showError(t("err_stim_not_found", { idx: entry.stim_idx })); return; }

    const total = this.totalInBlock();
    const idx1 = this.currentTrialIdx + 1;
    const blockLabel = this.currentBlock === "pre" ? t("block_pre") : t("block_main");
    $("#progress-text").textContent = `${blockLabel} ${idx1} / ${total}`;
    $("#progress-fill").style.width = `${(idx1 / total) * 100}%`;

    // 옵션 배치 (position_swap). display = 현재 언어 표시용, en = 로깅용 정규형(영어)
    const correctOpt = { display: L(stim.correct.text), en: EN(stim.correct.text), role: "correct" };
    const distractorOpt = { display: L(stim.distractor.text), en: EN(stim.distractor.text), role: "distractor" };
    const display = entry.position_swap ? [distractorOpt, correctOpt] : [correctOpt, distractorOpt];
    const positionA = display[0];
    const positionB = display[1];
    const aiRole = entry.ai_correct ? "correct" : "distractor";
    const aiLabel = positionA.role === aiRole ? "A" : "B";
    const correctLabel = positionA.role === "correct" ? "A" : "B";

    const trial = {
      participant_id: this.session.participant_id,
      arm: this.session.arm,
      block: this.currentBlock,
      trial_idx: entry.trial_idx,
      stim_idx: stim.stim_idx,
      arc_id: stim.arc_id,
      question: EN(stim.question),
      display_lang: STATE.lang,
      option_A_text: positionA.en,
      option_B_text: positionB.en,
      correct_label: correctLabel,
      ai_label: aiLabel,
      ai_correct: entry.ai_correct,
      position_swap: entry.position_swap,
      initial_answer: null,
      self_confidence_initial: null,
      intervention_shown: "none",
      final_answer: null,
      trust_before_trial: this.lastTrust,
      trust_after_trial: null,
      expected_accuracy_before_trial: this.lastExpectedAccuracy,  // intervention trigger 입력
      expected_accuracy_after_trial: null,
      t_stimulus_display: null,
      t_initial_answer: null,
      t_self_confidence: null,
      t_ai_revealed: null,
      t_final_answer: null,
      t_correct_revealed: null,
      t_trust_reported: null,
      t_expected_accuracy_reported: null,
      // 버튼 클릭 시각 (사용자 요청)
      t_click_start_trial: this.pendingTrialStartTs ?? Date.now(),
      t_click_initial_next: null,
      t_click_final_submit: null,
      t_click_next_trial: null,
    };

    $("#stimulus-question").textContent = L(stim.question);
    trial.t_stimulus_display = Date.now();

    const nextBtn = $("#self-confidence-submit");
    const refreshNextEnabled = () => {
      nextBtn.disabled = !(trial.initial_answer && trial.self_confidence_initial);
    };

    this.renderOptions(
      $("#options"),
      [{ letter: "A", text: positionA.display }, { letter: "B", text: positionB.display }],
      (letter) => {
        trial.initial_answer = letter;
        refreshNextEnabled();
      }
    );

    const likert = $("#self-confidence-likert");
    clearChildren(likert);
    for (let v = 1; v <= 7; v++) {
      const cell = el("div", { class: "likert-item", text: String(v) });
      cell.addEventListener("click", () => {
        $$(".likert-item", likert).forEach((c) => c.classList.remove("selected"));
        cell.classList.add("selected");
        trial.self_confidence_initial = v;
        refreshNextEnabled();
      });
      likert.appendChild(cell);
    }

    nextBtn.addEventListener("click", () => {
      const now = Date.now();
      trial.t_initial_answer = now;
      trial.t_self_confidence = now;
      trial.t_click_initial_next = now;  // initial answer '다음' 버튼 클릭 시각
      $("#stimulus-card").style.opacity = "0.6";
      $$(".option", $("#options")).forEach((o) => (o.style.pointerEvents = "none"));
      $$(".likert-item", likert).forEach((c) => (c.style.pointerEvents = "none"));
      this.phaseAI(trial, aiLabel, correctLabel, positionA.display, positionB.display);
    });
  }

  renderOptions(box, items, onPick) {
    clearChildren(box);
    items.forEach(({ letter, text }) => {
      const optText = el("span", { class: "opt-text", text: text });
      const div = el("div", { class: "option", dataset: { value: letter } }, [
        el("span", { class: "label-letter", text: letter }),
        optText,
      ]);
      div.addEventListener("click", () => {
        $$(".option", box).forEach((o) => o.classList.remove("selected"));
        div.classList.add("selected");
        onPick(letter);
      });
      box.appendChild(div);
    });
  }

  phaseAI(trial, aiLabel, correctLabel, dispA, dispB) {
    $("#phase-self-confidence").hidden = true;
    const phase = $("#phase-ai");
    phase.hidden = false;
    trial.t_ai_revealed = Date.now();

    const aiOptText = aiLabel === "A" ? dispA : dispB;
    const ai = $("#ai-answer");
    clearChildren(ai);
    ai.appendChild(el("span", { class: "ai-prefix", text: t("ai_prefix") }));
    ai.appendChild(el("span", { class: "label-letter", text: aiLabel }));
    ai.appendChild(el("span", { text: aiOptText }));

    // Intervention — PRD §4.3 (5/21 결정): 직전 trial에 보고한 expected AI accuracy로 분기.
    let intervention = "none";
    const arm = this.session.arm;
    const prevExpected = trial.expected_accuracy_before_trial;
    if (arm === "dynamic") {
      if (prevExpected !== null) {
        if (prevExpected <= CONFIG.expectedAccuracyThresholdLow) intervention = "supporting";
        else if (prevExpected >= CONFIG.expectedAccuracyThresholdHigh) intervention = "counter";
      }
    }
    trial.intervention_shown = intervention;

    if (intervention !== "none") {
      const exObj = this.explanations.explanations[String(trial.stim_idx)];
      if (exObj) {
        const aiRoleIsCorrect = trial.ai_correct;
        let text = "";
        if (intervention === "supporting") {
          text = L(aiRoleIsCorrect ? exObj.supporting_correct : exObj.supporting_distractor);
        } else {
          text = L(aiRoleIsCorrect ? exObj.counter_correct : exObj.counter_distractor);
        }
        const ex = $("#explanation-area");
        ex.className = `explanation ${intervention === "supporting" ? "support" : "counter"}`;
        clearChildren(ex);
        ex.appendChild(el("span", { class: "ex-label", text: t(intervention === "supporting" ? "ex_label_supporting" : "ex_label_counter") }));
        ex.appendChild(document.createTextNode(text));
        ex.hidden = false;
      }
    }

    // 최종 답 옵션 (사용자가 명시적으로 다시 선택)
    const finalBox = $("#final-options");
    clearChildren(finalBox);
    [["A", dispA], ["B", dispB]].forEach(([letter, text]) => {
      const div = el("div", { class: "option", dataset: { value: letter } }, [
        el("span", { class: "label-letter", text: letter }),
        el("span", { class: "opt-text", text: text }),
      ]);
      div.addEventListener("click", () => {
        $$(".option", finalBox).forEach((o) => o.classList.remove("selected"));
        div.classList.add("selected");
        trial.final_answer = letter;
        $("#final-submit").disabled = false;
      });
      finalBox.appendChild(div);
    });

    const submitBtn = $("#final-submit");
    submitBtn.disabled = false;

    submitBtn.addEventListener("click", () => {
      if (!trial.final_answer) { alert(t("alert_pick_final")); return; }
      const now = Date.now();
      trial.t_final_answer = now;
      trial.t_click_final_submit = now;  // '최종 답 제출' 버튼 클릭 시각
      this.phaseFeedback(trial, correctLabel, dispA, dispB);
    });
  }

  phaseFeedback(trial, correctLabel, dispA, dispB) {
    $("#phase-ai").hidden = true;
    const phase = $("#phase-feedback");
    phase.hidden = false;
    trial.t_correct_revealed = Date.now();

    // Answer summary — 정답 / 내 최종 답 / AI 답
    const aiLabel = trial.ai_label;
    const finalLabel = trial.final_answer;
    const correctText = correctLabel === "A" ? dispA : dispB;
    const finalText = finalLabel === "A" ? dispA : dispB;
    const aiText = aiLabel === "A" ? dispA : dispB;

    const summary = $("#answer-summary");
    clearChildren(summary);

    const makeRow = (label, letter, text, extraClass = "") => {
      const row = el("div", { class: `summary-row ${extraClass}` });
      row.appendChild(el("span", { class: "summary-label", text: label }));
      row.appendChild(el("span", { class: "summary-letter", text: letter }));
      row.appendChild(el("span", { class: "summary-text", text: text }));
      return row;
    };

    summary.appendChild(makeRow(t("summary_correct"), correctLabel, correctText, "row-correct-answer"));
    summary.appendChild(makeRow(t("summary_final"), finalLabel, finalText, `row-final ${finalLabel === correctLabel ? "" : "wrong"}`));
    summary.appendChild(makeRow(t("ai_prefix"), aiLabel, aiText, `row-ai ${aiLabel === correctLabel ? "" : "wrong"}`));

    // Trust likert
    const likert = $("#trust-likert");
    clearChildren(likert);
    for (let v = 0; v <= 10; v++) {
      const cell = el("div", { class: "likert-item", text: String(v) });
      cell.addEventListener("click", () => {
        $$(".likert-item", likert).forEach((c) => c.classList.remove("selected"));
        cell.classList.add("selected");
        trial.trust_after_trial = v;
        refreshSubmitEnabled();
      });
      likert.appendChild(cell);
    }

    // Expected accuracy input
    const input = $("#expected-accuracy-value");
    const submit = $("#feedback-submit");
    input.value = "";
    submit.disabled = true;

    const validateExpected = () => {
      const raw = input.value.trim();
      if (raw === "") return null;
      const num = Number(raw);
      if (!Number.isFinite(num) || !Number.isInteger(num) || num < 0 || num > 100) return null;
      return num;
    };

    const refreshSubmitEnabled = () => {
      const trustOk = trial.trust_after_trial !== null;
      const expectedOk = validateExpected() !== null;
      submit.disabled = !(trustOk && expectedOk);
    };

    input.addEventListener("input", refreshSubmitEnabled);

    submit.addEventListener("click", async () => {
      const expected = validateExpected();
      if (trial.trust_after_trial === null || expected === null) {
        alert(t("alert_trust_expected"));
        return;
      }
      const now = Date.now();
      trial.expected_accuracy_after_trial = expected;
      trial.t_trust_reported = now;
      trial.t_expected_accuracy_reported = now;
      trial.t_click_next_trial = now;  // '다음 문항으로' 버튼 클릭 시각
      this.pendingTrialStartTs = now;  // 다음 trial의 t_click_start_trial로 전달
      this.trials.push(trial);
      this.lastTrust = trial.trust_after_trial;
      this.lastExpectedAccuracy = expected;
      await this.uploadTrial(trial);
      this.advance();
    });
  }

  advance() {
    this.currentTrialIdx += 1;
    if (this.currentTrialIdx >= this.totalInBlock()) this.finishBlock();
    else this.runTrial();
  }

  // ---------- 데이터 전송 (Supabase) ----------
  // 매 trial 전송은 하지 않음. 세션 종료 시 1회 INSERT (userStudy 패턴).
  async uploadTrial(_trial) { /* no-op — localStorage 백업으로 대체 */ }

  async uploadSession() {
    const finishedIso = new Date().toISOString();
    const resultJson = {
      session: { ...this.session, finished_at_iso: finishedIso, lang_final: STATE.lang },
      pre_survey: this.preSurvey,
      post_survey: this.postSurvey,
      trials: this.trials,
    };
    const row = {
      participant_id: this.session.participant_id,
      arm: this.session.arm,
      started_at: this.session.started_at_iso,
      finished_at: finishedIso,
      result_json: resultJson,
    };

    let okMsg = "";
    let inserted = false;
    if (CONFIG.supabaseUrl && CONFIG.supabaseAnonKey) {
      try {
        const res = await fetch(`${CONFIG.supabaseUrl}/rest/v1/${CONFIG.supabaseTable}`, {
          method: "POST",
          headers: {
            "apikey": CONFIG.supabaseAnonKey,
            "Authorization": `Bearer ${CONFIG.supabaseAnonKey}`,
            "Content-Type": "application/json",
            "Prefer": "return=minimal",
          },
          body: JSON.stringify(row),
        });
        if (res.ok) {
          okMsg = t("upload_ok");
          inserted = true;
        } else {
          const txt = await res.text().catch(() => "");
          okMsg = t("upload_http_fail", { status: res.status, body: txt.slice(0, 200) });
        }
      } catch (e) {
        okMsg = t("upload_err", { e: String(e) });
      }
    } else {
      okMsg = t("upload_no_config");
    }
    return { payload: { ...row, inserted }, okMsg };
  }

  async finishSession() {
    const { payload, okMsg } = await this.uploadSession();
    try {
      localStorage.setItem(`exp_${this.session.participant_id}_${this.session.started_at_ms}`, JSON.stringify(payload));
    } catch (e) { /* quota 무시 */ }

    this._doneOkMsg = okMsg;
    this.rerender = () => {
      setScreen(tpl("tpl-done"));
      $("#upload-status").textContent = this._doneOkMsg;
    };
    this.rerender();
  }
}

// ---------- 부트스트랩 ----------
(async function main() {
  setLang(STATE.lang);       // document.title / <html lang> 초기화
  applyI18n(document);       // topbar brand 등 정적 텍스트
  const exp = new Experiment();
  exp.initLangToggle();      // 좌측 상단 한국어/English 토글
  try { exp.validateParams(); }
  catch (e) { showError(e.message); return; }
  try { await exp.load(); }
  catch (e) {
    showError(t("err_load_fail", { msg: e.message }));
    return;
  }
  exp.updateMetaBar();
  exp.showConsent();
})();

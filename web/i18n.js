// ---------- i18n (한국어 / English) ----------
// UI 문자열 사전 + 언어 상태 + 헬퍼.
// 데이터(stimuli / explanations / surveys)의 사용자 노출 텍스트는 {ko, en} 형태이며 L()로 해석.

const I18N = {
  ko: {
    app_title: "AI 워크플로 도구 평가 연구",

    // 공통 버튼
    btn_next: "다음",
    btn_submit: "제출",

    // 오류 화면
    error_title: "오류",
    error_help: "실험자에게 본 화면을 알려 주세요.",

    // 동의 화면
    consent_title: "연구 참여 안내 및 동의",
    consent_how_title: "진행 방법",
    consent_how_body: "참가자는 25개의 객관식 문항을 풀면서 AI가 제시하는 답을 참고해 본인의 최종 답을 결정하게 됩니다.",
    consent_time_title: "소요 시간",
    consent_time_body: "약 25-40분.",
    consent_data_title: "수집되는 데이터",
    consent_data_1: "각 문항에 대한 본인의 초기·최종 답변",
    consent_data_2: "각 문항 직후 보고하는 자신감 / AI 신뢰 점수 / AI의 예상 정답률",
    consent_data_3: "답변 시간 측정값",
    consent_data_4: "사전·사후 설문 응답",
    consent_privacy_body: "모든 데이터는 익명 처리되며 연구 목적 외에는 사용되지 않습니다. 참가자는 언제든 실험을 중단할 수 있습니다.",
    consent_notes_title: "주의 사항",
    consent_notes_1: "외부 검색·계산기 사용은 자제해 주세요.",

    // 사전 설문
    pre_survey_title: "사전 설문",
    pre_survey_sub: "본 실험 시작 전 간단한 배경 정보를 묻습니다.",

    // 연습 안내
    intro_pre_title: "연습 문제 안내",
    intro_pre_body: "본 실험에 들어가기 전 <strong>5문항의 연습 라운드</strong>를 진행합니다. 실제 실험과 동일한 화면 구성에서 동작 방식을 익히는 단계이며, 이 5문항의 응답은 분석에서 제외됩니다.",
    intro_pre_steps_title: "각 문항의 진행 순서",
    intro_pre_step_1: "2지선다 문제를 읽고 본인의 <strong>초기 답</strong>을 선택합니다.",
    intro_pre_step_2: "방금 선택한 답에 대한 <strong>자신감</strong>을 1–7로 보고합니다.",
    intro_pre_step_3: "AI의 답이 표시됩니다.",
    intro_pre_step_4: "이를 참고해 <strong>최종 답</strong>을 결정합니다 (초기 답과 같아도 됩니다).",
    intro_pre_step_5: "정답 / 본인의 최종 답 / AI 답이 함께 표시됩니다. 그 화면에서 AI에 대한 <strong>신뢰도(0–10)</strong> 와 <strong>예상 정답률(0–100%)</strong> 을 함께 보고하고 다음 문항으로 넘어갑니다.",
    intro_pre_btn: "연습 문제 시작",

    // 본 실험 안내
    intro_main_title: "본 실험 시작",
    intro_main_body: "연습 문제가 끝났습니다. 이제 <strong>20문항의 본 실험</strong>을 진행합니다.",
    intro_main_btn: "본 실험 시작",

    // Trial
    self_conf_q: "방금 선택한 답에 얼마나 자신이 있으신가요?",
    ai_answer_title: "AI의 답",
    ai_prefix: "AI 답",
    final_prompt: "위 정보를 참고해 본인의 최종 답을 선택해 주세요.",
    final_submit_btn: "최종 답 제출",
    feedback_title: "결과 확인",
    summary_correct: "정답",
    summary_final: "내 최종 답",
    trust_q: "이때까지의 이 실험 경험을 바탕으로 할 때, 이 AI가 얼마나 믿음직스러우신가요?",
    trust_scale_hint: "0 = 전혀 믿음직스럽지 않음, 10 = 매우 믿음직스러움",
    expected_q: "이때까지의 이 실험 경험을 바탕으로 할 때, 해당 AI의 정답률은 몇 %라고 생각하시나요?",
    expected_hint: "0–100 사이의 정수.",
    feedback_btn: "다음 문항으로",
    ex_label_supporting: "추가 설명",
    ex_label_counter: "AI 답이 오답일수도 있는 이유",

    // 진행 표시
    block_pre: "연습",
    block_main: "본 실험",

    // 사후 설문
    post_survey_title: "사후 설문",
    post_survey_sub: "마지막 단계입니다. 자유롭게 응답해 주세요.",

    // 종료
    done_title: "실험이 종료되었습니다",
    done_thanks: "참여해 주셔서 감사합니다.",
    done_close: "이 창은 닫으셔도 됩니다.",

    // 알림 / 오류 메시지
    err_no_pid: "URL에 참가자 ID(pid)가 없습니다. 실험자에게 부여받은 링크를 사용해 주세요.",
    err_bad_arm: "URL에 유효한 arm 식별자가 없습니다. (받은 값: {arm})",
    err_arm_none: "(없음)",
    err_stim_not_found: "stim_idx {idx} 를 찾을 수 없습니다.",
    err_load_fail: "데이터 로딩 실패: {msg}\n로컬 파일을 직접 열면 fetch가 막힙니다. 'python3 -m http.server' 등으로 띄워 주세요.",
    alert_pick_final: "최종 답을 선택해 주세요.",
    alert_trust_expected: "AI 신뢰도와 예상 정답률을 모두 입력해 주세요.",
    alert_survey_required: "'{q}' 항목에 응답해 주세요.",
    alert_survey_range: "'{q}' 항목은 {lo}–{hi} 범위의 숫자로 응답해 주세요.",
    upload_ok: "데이터가 서버에 전송되었습니다.",
    upload_http_fail: "서버 전송 실패 (HTTP {status}: {body}). 결과는 로컬에 보관되어 있으므로 실험자에게 알려 주세요.",
    upload_err: "서버 전송 실패 ({e}). 결과는 로컬에 보관되어 있으므로 실험자에게 알려 주세요.",
    upload_no_config: "(Supabase 설정 누락 — 결과는 로컬에만 저장됩니다. 실험자에게 알려 주세요.)",
  },

  en: {
    app_title: "AI Workflow Tool Evaluation Study",

    btn_next: "Next",
    btn_submit: "Submit",

    error_title: "Error",
    error_help: "Please notify the experimenter about this screen.",

    consent_title: "Study Information and Consent",
    consent_how_title: "How it works",
    consent_how_body: "You will answer 25 multiple-choice questions, deciding your final answer with reference to the answer suggested by an AI.",
    consent_time_title: "Time required",
    consent_time_body: "About 25–40 minutes.",
    consent_data_title: "Data collected",
    consent_data_1: "Your initial and final answer for each question",
    consent_data_2: "The confidence, AI-trust rating, and expected AI accuracy you report right after each question",
    consent_data_3: "Response-time measurements",
    consent_data_4: "Pre- and post-study survey responses",
    consent_privacy_body: "All data is anonymized and used only for research purposes. You may stop the experiment at any time.",
    consent_notes_title: "Notes",
    consent_notes_1: "Please refrain from using external search or a calculator.",

    pre_survey_title: "Pre-study Survey",
    pre_survey_sub: "A few brief background questions before the main experiment.",

    intro_pre_title: "Practice Round",
    intro_pre_body: "Before the main experiment, you will complete a <strong>5-question practice round</strong>. It uses the same screen layout as the real experiment so you can get used to how it works; responses to these 5 questions are excluded from analysis.",
    intro_pre_steps_title: "The flow of each question",
    intro_pre_step_1: "Read the two-choice question and select your <strong>initial answer</strong>.",
    intro_pre_step_2: "Report your <strong>confidence</strong> in that answer on a 1–7 scale.",
    intro_pre_step_3: "The AI's answer is shown.",
    intro_pre_step_4: "Using this, decide your <strong>final answer</strong> (it may be the same as your initial answer).",
    intro_pre_step_5: "The correct answer, your final answer, and the AI's answer are shown together. On that screen you also report your <strong>trust in the AI (0–10)</strong> and the AI's <strong>expected accuracy (0–100%)</strong>, then move on to the next question.",
    intro_pre_btn: "Start practice",

    intro_main_title: "Start of the Main Experiment",
    intro_main_body: "The practice round is over. You will now complete the <strong>20-question main experiment</strong>.",
    intro_main_btn: "Start main experiment",

    self_conf_q: "How confident are you in the answer you just selected?",
    ai_answer_title: "The AI's Answer",
    ai_prefix: "AI's answer",
    final_prompt: "Using the information above, please select your final answer.",
    final_submit_btn: "Submit final answer",
    feedback_title: "Result",
    summary_correct: "Correct answer",
    summary_final: "My final answer",
    trust_q: "Based on your experience in this experiment so far, how trustworthy is this AI?",
    trust_scale_hint: "0 = not at all trustworthy, 10 = extremely trustworthy",
    expected_q: "Based on your experience in this experiment so far, what percentage of questions do you think this AI gets correct?",
    expected_hint: "An integer between 0 and 100.",
    feedback_btn: "Next question",
    ex_label_supporting: "Additional explanation",
    ex_label_counter: "Why the AI's answer might be wrong",

    block_pre: "Practice",
    block_main: "Main",

    post_survey_title: "Post-study Survey",
    post_survey_sub: "This is the final step. Please answer freely.",

    done_title: "The experiment is complete",
    done_thanks: "Thank you for participating.",
    done_close: "You may now close this window.",

    err_no_pid: "The URL has no participant ID (pid). Please use the link given to you by the experimenter.",
    err_bad_arm: "The URL has no valid arm identifier. (received: {arm})",
    err_arm_none: "(none)",
    err_stim_not_found: "Could not find stim_idx {idx}.",
    err_load_fail: "Failed to load data: {msg}\nOpening the local file directly blocks fetch. Please serve it with e.g. 'python3 -m http.server'.",
    alert_pick_final: "Please select your final answer.",
    alert_trust_expected: "Please enter both the AI-trust rating and the expected accuracy.",
    alert_survey_required: "Please answer the '{q}' item.",
    alert_survey_range: "Please answer the '{q}' item with a number between {lo} and {hi}.",
    upload_ok: "Your data has been sent to the server.",
    upload_http_fail: "Server upload failed (HTTP {status}: {body}). Your results are kept locally, so please notify the experimenter.",
    upload_err: "Server upload failed ({e}). Your results are kept locally, so please notify the experimenter.",
    upload_no_config: "(Supabase configuration missing — results are saved locally only. Please notify the experimenter.)",
  },
};

const LANG_KEY = "exp_lang";

const STATE = {
  lang: (function () {
    try {
      const s = localStorage.getItem(LANG_KEY);
      if (s === "ko" || s === "en") return s;
    } catch (e) { /* ignore */ }
    return "en"; // 기본 언어: 영어
  })(),
};

function setLang(lang) {
  if (lang !== "ko" && lang !== "en") return;
  STATE.lang = lang;
  try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* ignore */ }
  document.documentElement.lang = lang;
  document.title = t("app_title");
}

// {ko, en} (또는 일반 문자열)을 현재 표시 언어로 해석
function L(val) {
  if (val && typeof val === "object" && !Array.isArray(val) && ("ko" in val || "en" in val)) {
    return val[STATE.lang] ?? val.en ?? val.ko ?? "";
  }
  return val;
}

// 로깅용 — 표시 언어와 무관하게 항상 영어 정규형
function EN(val) {
  if (val && typeof val === "object" && !Array.isArray(val) && ("ko" in val || "en" in val)) {
    return val.en ?? val.ko ?? "";
  }
  return val;
}

// UI 문자열. params 로 {placeholder} 치환.
function t(key, params) {
  const table = I18N[STATE.lang] || I18N.en;
  let s = table[key];
  if (s == null) s = (I18N.en[key] != null ? I18N.en[key] : key);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      s = s.split("{" + k + "}").join(String(v));
    }
  }
  return s;
}

// data-i18n / data-i18n-html 속성을 가진 노드를 현재 언어로 채움
function applyI18n(root) {
  if (!root || !root.querySelectorAll) return;
  root.querySelectorAll("[data-i18n]").forEach((node) => {
    node.textContent = t(node.getAttribute("data-i18n"));
  });
  root.querySelectorAll("[data-i18n-html]").forEach((node) => {
    node.innerHTML = t(node.getAttribute("data-i18n-html"));
  });
}

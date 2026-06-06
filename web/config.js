// 실험 설정.
const CONFIG = {
  // Supabase backend. Credentials are intentionally left blank in the public
  // repository. To persist sessions to your own backend, copy `.env.example` to
  // `.env`, create a Supabase project (see README → "Reproducing the experiment"),
  // and paste your project URL + anon key here. Leaving these blank runs the
  // study with NO backend — each completed session is saved to the browser's
  // localStorage instead. The anon key is a public client key, guarded by an
  // insert-only Row Level Security policy.
  supabaseUrl: "",        // e.g. https://<project-ref>.supabase.co
  supabaseAnonKey: "",    // Supabase anon (public) key
  supabaseTable: "dynamic_ui_sessions",

  // PRD §4.3 — Intervention trigger는 expected AI accuracy 기반 (5/21 결정).
  // calibrated zone = 61 ≤ expected ≤ 79 (실제 70% ± 10, 경계 60·80은 intervention 쪽).
  // 사람들이 5–10% 단위로 응답하는 경향이 있어 경계 60·80을 under/over trust로 처리 (2026-05-19 결정).
  expectedAccuracyThresholdLow: 60,   // 직전 expected ≤ 60 → supporting explanation (under trust)
  expectedAccuracyThresholdHigh: 80,  // 직전 expected ≥ 80 → counter explanation (over trust)

  // PRD §4.2 — trust Likert (0–10)는 measurement로 유지. 분석 단계에서 expected accuracy와의 dissociation 검증.
  trustScaleMin: 0,
  trustScaleMax: 10,

  // 유효한 arm 식별자 (URL ?arm= 값과 매칭)
  arms: {
    baseline: "Baseline",
    dynamic: "DynamicUI"
  },

  version: "0.3.0"
};

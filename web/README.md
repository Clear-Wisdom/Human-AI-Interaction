# Trust-Adaptive Dynamic UI — Experiment & Data

This directory accompanies the paper as a reproducibility appendix. It contains
**(1)** the full client-side implementation of the experiment and **(2)** the
de-identified pilot data it produced. The experiment is a self-contained static
single-page app (vanilla HTML/CSS/JS, no build step); the human-AI decision task
asks participants to answer two-option science questions, optionally see an AI
suggestion, and report trust and expected AI accuracy after each item.

This README is written for two audiences:

- **Readers who want to inspect the raw data** → jump to [§1](#1-inspecting-the-raw-data-no-setup).
- **Readers who want to re-run / modify the experiment** → jump to [§2](#2-reproducing-the-experiment).

## Repository layout

```
web/
├── index.html            # SPA entry point
├── style.css
├── config.js             # Experiment parameters + (blank) Supabase credentials
├── i18n.js               # Korean/English UI string dictionary + language helpers
├── app.js                # All logic: state machine, arm-conditional UI, upload
├── .env.example          # Template for your own Supabase credentials (see §2)
├── data/
│   ├── stimuli.json      # Items (bilingual: each text is {ko, en})
│   ├── schedule.json     # Trial sequence + AI-correctness array (shared by all participants)
│   ├── explanations.json # 4 explanation variants per item (Supporting/Counter × correct/distractor)
│   └── surveys.json      # Pre/post survey questions (bilingual)
└── backups/
    ├── pid_<id>_<ts>.json # Released raw data — one file per session
    └── overall.json       # Aggregated view of all sessions, grouped by arm
```

The original stimulus curation (ARC science items, filtered to two options) lives
in `../arc_curation/`.

## Conditions (arms)

Each participant is assigned to one of two between-subjects arms:

| Arm value (`?arm=`) | Label | Behavior |
|---|---|---|
| `baseline` | Baseline | Static UI; AI suggestion shown the same way on every trial. |
| `dynamic` | DynamicUI | When the participant's previous-trial **expected AI accuracy** falls outside the calibrated band, the UI adapts: an under-trust reading triggers a *supporting* explanation, an over-trust reading triggers a *counter* explanation. |

The adaptation trigger and thresholds are defined in `config.js` (see
[§5](#5-experiment-design-parameters)).

---

## 1. Inspecting the raw data (no setup)

All released data is plain JSON under `backups/` — **no backend, server, or
credentials are needed to read it.** Participants are identified only by an
arbitrary numeric `participant_id`; no names, emails, IP addresses, or other
identifiers were collected or stored.

- **`backups/pid_<id>_<ts>.json`** — one file per completed session. Each contains
  a `rows` array; `rows[0].result_json` holds the full session (see schema below).
- **`backups/overall.json`** — every session merged into one file and grouped by
  arm (`by_arm.baseline`, `by_arm.dynamic`), with
  `source_files`, `total_sessions`, and `total_participants` at the top. Use this
  for analysis; use the per-session files if you want to audit individual records.

### `result_json` structure

```
result_json
├── session        # arm, arm_label, participant_id, started_at_iso,
│                  #   started_at_ms, finished_at_iso, version
├── pre_survey     # e.g. llm_knowledge: {index, text}, llm_use_frequency: {index, text}
├── post_survey    # e.g. expected_ai_accuracy_final (0–100)
└── trials[]       # one object per trial (see fields below)
```

### Per-trial fields

- **Identity / condition** — `participant_id`, `arm`, `block` (`"pre"` = practice,
  `"main"` = analyzed), `trial_idx`, `stim_idx`, `arc_id`
- **Item** — `question`, `option_A_text`, `option_B_text`, `correct_label`
  (text fields store the item as it was shown to the participant)
- **AI** — `ai_label`, `ai_correct`, `position_swap`
- **Responses** — `initial_answer`, `self_confidence_initial` (0–10), `final_answer`
- **Intervention** — `intervention_shown` (`"none"` | `"supporting"` | `"counter"`)
- **Trust & expected accuracy** — `trust_before_trial`, `trust_after_trial`
  (Likert 0–10; kept purely as a measure, separate from the trigger),
  `expected_accuracy_before_trial`, `expected_accuracy_after_trial`
  (integer 0–100; the value that drives the adaptive intervention).
  The first trial's `*_before_*` values are `null` (no prior trial).
- **Timestamps** (epoch ms) — `t_stimulus_display`, `t_click_start_trial`,
  `t_initial_answer`, `t_click_initial_next`, `t_self_confidence`, `t_ai_revealed`,
  `t_final_answer`, `t_click_final_submit`, `t_correct_revealed`,
  `t_trust_reported`, `t_expected_accuracy_reported`, `t_click_next_trial`

---

## 2. Reproducing the experiment

### Requirements

- A modern browser.
- Any static file server (examples use Python 3, which ships with macOS/Linux).
- *(Optional)* a Supabase project, only if you want sessions written to a database
  rather than the browser's localStorage.

### 2a. Run the task locally — no backend required

```bash
cd web
python3 -m http.server 8765
```

Then open a participant link, supplying the two URL parameters:

```
http://localhost:8765/?pid=1&arm=baseline
```

- `pid` — participant ID (any string; numbers recommended for convenience).
- `arm` — one of `baseline`, `dynamic`. **Required**; an invalid
  value shows an error screen.

Opening the file directly via `file://` will **not** work — the app `fetch()`es the
JSON data files, which browsers block on the `file://` scheme.

With credentials left blank (the default), each completed session is saved to the
browser's **localStorage** under the key `exp_<pid>_<started_at_ms>`. To export all
sessions you have run in the current browser, paste this into the DevTools console:

```js
Object.keys(localStorage)
  .filter(k => k.startsWith('exp_'))
  .map(k => JSON.parse(localStorage[k]));
```

Each entry has the same `result_json` shape documented in §1.

### 2b. Persist sessions to your own Supabase (optional)

1. Create a free project at <https://supabase.com> and run this schema (SQL Editor):

   ```sql
   create table dynamic_ui_sessions (
     id              uuid primary key default gen_random_uuid(),
     participant_id  text not null,
     arm             text not null check (arm in ('baseline','dynamic')),
     started_at      timestamptz,
     finished_at     timestamptz,
     result_json     jsonb not null,
     created_at      timestamptz not null default now()
   );

   alter table dynamic_ui_sessions enable row level security;
   create policy "anon insert only" on dynamic_ui_sessions
     for insert to anon with check (true);
   ```

   The Row Level Security policy lets the public **anon** key `INSERT` only;
   `SELECT`/`UPDATE`/`DELETE` require the `service_role` key (Supabase Dashboard).

2. Provide your credentials. Copy the template and fill it in from
   **Dashboard → Project Settings → API**:

   ```bash
   cp .env.example .env      # then edit .env with your URL + anon key
   ```

   Because this is a no-build static site, the browser cannot read `.env` directly —
   it is only your private, gitignored record. Paste the same two values into
   `config.js`:

   ```js
   supabaseUrl: "https://<your-project-ref>.supabase.co",
   supabaseAnonKey: "<your-anon-public-key>",
   ```

3. Run the server and complete a session. On the post-survey submit, the app sends
   one `INSERT` (1 row = 1 session); `result_json` carries every trial plus the
   pre/post surveys and timestamps. The result is always also written to
   localStorage, so a network failure never loses data.

4. Read your results back in the Supabase Dashboard → Table Editor, or via SQL:

   ```sql
   select participant_id, arm, started_at, finished_at,
          jsonb_array_length(result_json->'trials') as n_trials
   from dynamic_ui_sessions
   order by created_at desc;
   ```

### 2c. Deploying (optional)

The app is fully static, so it can be served from any static host (e.g. Vercel,
GitHub Pages, Netlify). For per-participant links, distribute URLs of the form
`https://<your-host>/?pid=<id>&arm=<arm>` after deciding your arm assignment.

---

## 3. Language (Korean / English)

All items, explanations, surveys, and UI text are bilingual. A top-left toggle
switches language at runtime; the choice is stored in `localStorage` (`exp_lang`).
**The default language is English.** In the data files, every participant-facing
string is a `{ "ko": ..., "en": ... }` pair, resolved to the active language by
`i18n.js`. The released pilot data was collected in Korean, so the logged
`question` / `option_*_text` fields appear in Korean; the English counterparts for
every item are available in `data/stimuli.json`.

## 4. How a session runs (upload behavior)

- Per-trial results accumulate in memory and are mirrored to localStorage, so the
  run never depends on the network mid-session.
- A single `INSERT` happens once, at post-survey submission.
- If Supabase is unconfigured (blank credentials), the session completes normally
  and is kept in localStorage only; the done screen reports that no backend was
  configured.

## 5. Experiment design parameters

These live in `config.js` and are the main knobs for replication or variation:

| Parameter | Meaning |
|---|---|
| `expectedAccuracyThresholdLow` (60) | Previous-trial expected accuracy ≤ 60 → under-trust → *supporting* explanation. |
| `expectedAccuracyThresholdHigh` (80) | Previous-trial expected accuracy ≥ 80 → over-trust → *counter* explanation. |
| calibrated band | 61–79 (true AI accuracy was 70% ± 10); no intervention. |
| `trustScaleMin` / `trustScaleMax` (0 / 10) | Trust Likert range (measure only — not the trigger). |
| `arms` | Maps `?arm=` values to display labels. |

## 6. Where to change things

| To change… | Edit |
|---|---|
| Intervention thresholds | `config.js` |
| Trial order, AI-correctness array | `data/schedule.json` |
| Explanation texts | `data/explanations.json` |
| Survey questions | `data/surveys.json` |
| Stimuli | `data/stimuli.json` (curated from `../arc_curation/`) |
| Cover story / consent text | the `tpl-consent` template in `index.html` |

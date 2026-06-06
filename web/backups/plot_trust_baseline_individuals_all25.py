"""Plot per-participant trust (0-10 Likert) trajectories for the baseline arm
across all 25 trials (5 pre + 20 main).

x: trial position (1-25; 1-5 pre, 6-25 main)
y: trust (0-10 Likert, full range)
Each baseline-arm participant gets their own gray-shaded line.
Yellow vertical bands on AI-wrong trials.
Gray dotted vertical line marks pre/main boundary.
No 70%-anchor reference line (trust scale has no validated calibrated value).

Output: plots/trust_baseline_individuals_all25.png
"""

import json
import pathlib
from collections import defaultdict

import matplotlib.pyplot as plt
import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
PLOTS_DIR = HERE / "plots"
TARGET_ARM = "baseline"
N_PRE = 5


def load_all_trials(arm: str):
    with (HERE / "overall.json").open() as f:
        overall = json.load(f)

    per_pid: dict[str, dict[int, float]] = defaultdict(dict)
    wrong_positions: set[int] = set()

    for row in overall["by_arm"][arm]["rows"]:
        pid = row["participant_id"]
        for trial in row["result_json"]["trials"]:
            block = trial.get("block")
            trial_idx = trial.get("trial_idx")
            if block == "pre":
                pos = trial_idx
            elif block == "main":
                pos = N_PRE + trial_idx
            else:
                continue
            trust = trial.get("trust_after_trial")
            if trust is not None:
                per_pid[pid][pos] = trust
            if not trial.get("ai_correct"):
                wrong_positions.add(pos)

    return per_pid, sorted(wrong_positions)


def main():
    per_pid, wrong_positions = load_all_trials(TARGET_ARM)
    pids = sorted(per_pid.keys(), key=lambda p: int(p) if p.isdigit() else p)
    n = len(pids)
    print(f"{TARGET_ARM}: {n} participants, AI-wrong at {wrong_positions}")

    fig, ax = plt.subplots(figsize=(13, 6))

    for i, wp in enumerate(wrong_positions):
        ax.axvline(
            wp, color="gold", linewidth=7, alpha=0.3, zorder=0,
            label="AI-wrong trial" if i == 0 else None,
        )

    ax.axvline(
        N_PRE + 0.5, color="gray", linestyle=":", linewidth=1.2, zorder=1,
        label="Pre / Main boundary",
    )

    cmap = plt.get_cmap("Greys")
    shades = np.linspace(0.35, 0.95, n)
    for pid, shade in zip(pids, shades):
        positions = sorted(per_pid[pid].keys())
        values = [per_pid[pid][p] for p in positions]
        ax.plot(
            positions, values,
            marker="o", linewidth=1.6, markersize=4,
            color=cmap(shade),
            label=f"pid {pid}",
        )

    all_positions = sorted({p for pid in pids for p in per_pid[pid].keys()})
    ax.set_xlim(0.5, max(all_positions) + 0.5)
    ax.set_ylim(0, 10)
    ax.set_xticks(all_positions)
    ax.set_yticks(range(0, 11))
    ax.set_xlabel("Trial position (1–5 pre, 6–25 main)")
    ax.set_ylabel("Trust (0–10 Likert)")
    ax.set_title(f"Per-participant trust — {TARGET_ARM} arm (n={n}, all 25 trials)")
    ax.grid(alpha=0.3)
    ax.legend(loc="lower right", ncol=2, fontsize=9, framealpha=0.95)
    fig.tight_layout()

    PLOTS_DIR.mkdir(exist_ok=True)
    out = PLOTS_DIR / "trust_baseline_individuals_all25.png"
    fig.savefig(out, dpi=150)
    plt.close(fig)
    print(f"Wrote {out.name}")


if __name__ == "__main__":
    main()

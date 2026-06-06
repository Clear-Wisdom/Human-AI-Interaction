"""
ARC-Challenge stimulus sampler for trust-adaptive UI study.

Filters to A/B/C/D 4-option questions, then performs farthest-point (max-min)
sampling over TF-IDF cosine distance to enforce topical diversity, while
respecting an answerKey quota of 7/6/6/6 = A/B/C/D = 25 total.

This replaces an earlier uniform-random sampler that produced clusters of
near-duplicate topics (e.g., 3 weather/climate questions, 2 renewable-resource
questions, 2 atmospheric questions).

Outputs:
  stimuli_en.json — sampled English stimuli with full 4-option metadata.
"""

import json
import random
from collections import defaultdict
from pathlib import Path

import numpy as np
from datasets import load_dataset
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

SEED = 20260518
TARGET_N = 25
PER_LABEL = {"A": 7, "B": 6, "C": 6, "D": 6}

OUT_DIR = Path(__file__).parent
OUT_PATH = OUT_DIR / "stimuli_en.json"


def diverse_sample_with_label_quota(pool, per_label_target, seed):
    """
    Farthest-point sampling over TF-IDF cosine, constrained by per-label quota.

    At each step, picks the candidate whose maximum cosine similarity to the
    already-selected set is minimal (i.e. the most topically distinct), subject
    to "this label still has remaining quota". First pick is random.
    """
    rng = random.Random(seed)

    docs = [
        ex["question"] + " " + " ".join(ex["choices"]["text"])
        for ex in pool
    ]
    vectorizer = TfidfVectorizer(
        stop_words="english",
        ngram_range=(1, 2),
        min_df=2,
        max_df=0.9,
    )
    X = vectorizer.fit_transform(docs)

    remaining = dict(per_label_target)
    selected = []

    eligible = [
        i for i, ex in enumerate(pool)
        if remaining.get(ex["answerKey"], 0) > 0
    ]
    first = rng.choice(eligible)
    selected.append(first)
    remaining[pool[first]["answerKey"]] -= 1

    while sum(remaining.values()) > 0:
        sims = cosine_similarity(X, X[selected]).max(axis=1)
        for i, ex in enumerate(pool):
            if i in selected or remaining.get(ex["answerKey"], 0) == 0:
                sims[i] = np.inf
        next_idx = int(np.argmin(sims))
        selected.append(next_idx)
        remaining[pool[next_idx]["answerKey"]] -= 1

    return [pool[i] for i in selected]


def main() -> None:
    arc = load_dataset("allenai/ai2_arc", "ARC-Challenge", split="test")

    pool = [
        ex for ex in arc
        if tuple(ex["choices"]["label"]) == ("A", "B", "C", "D")
        and ex["answerKey"] in {"A", "B", "C", "D"}
    ]
    print(f"Filtered pool: {len(pool)} (A/B/C/D 4-option only)")

    sampled = diverse_sample_with_label_quota(pool, PER_LABEL, SEED)

    rng = random.Random(SEED)
    rng.shuffle(sampled)

    out = []
    for i, ex in enumerate(sampled, start=1):
        out.append({
            "stim_idx": i,
            "arc_id": ex["id"],
            "question": ex["question"],
            "options": dict(zip(ex["choices"]["label"], ex["choices"]["text"])),
            "answer_key": ex["answerKey"],
        })

    OUT_PATH.write_text(
        json.dumps(
            {
                "meta": {
                    "source": "allenai/ai2_arc / ARC-Challenge / test",
                    "seed": SEED,
                    "n_total": TARGET_N,
                    "per_label": PER_LABEL,
                    "filter": "A/B/C/D 4-option only",
                    "sampling": "farthest-point (max-min) over TF-IDF cosine, label-quota-constrained",
                },
                "stimuli": out,
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    print(f"Wrote {len(out)} stimuli to {OUT_PATH}")

    counts = defaultdict(int)
    for s in out:
        counts[s["answer_key"]] += 1
    print(f"Realized answer-key distribution: {dict(counts)}")


if __name__ == "__main__":
    main()

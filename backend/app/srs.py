"""SM-2 Spaced Repetition System scheduling utilities."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone


def compute_sm2(
    rating: str,
    repetitions: int,
    interval_days: int,
    ease_factor: float,
) -> dict[str, object]:
    """Compute next SM-2 review interval, ease factor, repetitions, and mastery score.

    rating: 'again' (1), 'hard' (3), 'good' (4), 'easy' (5)
    """
    quality_map = {
        "again": 1,
        "hard": 3,
        "good": 4,
        "easy": 5,
    }
    q = quality_map.get(rating.lower().strip(), 4)

    new_ef = ease_factor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
    new_ef = max(1.3, round(new_ef, 2))

    if q < 3:
        new_reps = 0
        new_interval = 1
    else:
        if repetitions == 0:
            new_interval = 1
        elif repetitions == 1:
            new_interval = 6
        else:
            new_interval = max(1, round(interval_days * new_ef))
        if q == 3:
            new_interval = max(1, round(new_interval * 0.8))
        elif q == 5:
            new_interval = max(2, round(new_interval * 1.25))
        new_reps = repetitions + 1

    now = datetime.now(timezone.utc)
    next_review = now + timedelta(days=new_interval if q >= 3 else 0, minutes=10 if q < 3 else 0)
    memory_strength = min(100, max(10, int(new_reps * 20 + (new_ef - 1.3) * 15)))
    mastered = new_reps >= 4 and new_interval >= 14

    return {
        "repetitions": new_reps,
        "interval_days": new_interval,
        "ease_factor": new_ef,
        "next_review_at": next_review.isoformat(),
        "memory_strength": memory_strength,
        "mastered": 1 if mastered else 0,
    }

from __future__ import annotations

import itertools
import json
import uuid
from collections import defaultdict
from typing import Any, Iterable

from database import connection, decode_json_fields, rows, utc_now
from services.preference_service import get_preferences
from services.wardrobe_service import list_items
from services.agentic_recommender import (
    critique_candidate,
    learned_preference_score,
    plan_recommendation,
    repetition_score,
    summarize_agent_run,
)
from services.trend_service import current_fashion_trends, trend_relevance
from services.compatibility_service import learned_compatibility_score


NEUTRALS = {
    "black", "white", "off white", "grey", "dark grey", "light grey",
    "beige", "dark beige", "light beige", "navy", "dark blue", "brown",
}
COLOR_FAMILIES = {
    "blue": {"blue", "dark blue", "light blue", "navy"},
    "red": {"red", "dark red", "light red", "pink", "dark pink", "light pink"},
    "green": {"green", "dark green", "light green", "olive"},
    "yellow": {"yellow", "dark yellow", "light yellow", "orange"},
    "purple": {"purple", "dark purple", "light purple"},
    "neutral": NEUTRALS,
}
FORMAL_WORDS = {
    "blazer", "coat", "shirt", "trousers", "pumps", "heels",
    "loafer", "suit", "tailored", "formal",
}
PROFESSIONAL_WORDS = {
    "blazer", "shirt", "trousers", "loafer", "pumps", "suit", "tailored",
    "structured", "professional", "office", "workwear",
}
PROFESSIONAL_DRESS_WORDS = {
    "shirt dress", "blazer dress", "tailored dress", "structured dress",
    "work dress", "office dress", "formal dress", "midi dress",
}
EVENT_WORDS = {
    "cocktail", "evening", "party", "fancy", "festive", "sequin", "satin",
    "silk", "velvet", "lace", "embellished", "gown", "heels", "pumps",
    "statement", "jewel", "metallic", "saree", "lehenga", "anarkali", "kurta",
}
DATE_WORDS = {
    "cocktail", "evening", "fancy", "satin", "silk", "velvet", "lace",
    "fitted", "romantic", "statement", "heels", "pumps",
}
TRAVEL_WORDS = {
    "casual", "relaxed", "comfortable", "breathable", "cotton", "linen",
    "sneakers", "trainer", "flats", "jeans", "t-shirt", "tee", "jogger",
}
CASUAL_WORDS = {
    "t-shirt", "tee", "jeans", "sneakers", "hoodie", "shorts", "casual",
}
SPORT_WORDS = {
    "sports", "legging", "sneakers", "trainer", "swim", "active",
}


def _words(items: Iterable[dict[str, Any]]) -> str:
    return " ".join(
        f"{item.get('subcategory', '')} {item.get('garment_group', '')} "
        f"{item.get('pattern', '') or ''} {item.get('fabric', '') or ''} "
        f"{item.get('fit', '') or ''} "
        f"{' '.join(item.get('style_tags') or [])} "
        f"{' '.join(item.get('occasion_tags') or [])}"
        for item in items
    ).lower()


def _color_family(color: str) -> str:
    value = color.lower()
    for family, names in COLOR_FAMILIES.items():
        if value in names:
            return family
    return value


def color_score(items: list[dict[str, Any]]) -> float:
    colors = [item["color_name"].lower() for item in items]
    non_neutral = [_color_family(color) for color in colors if color not in NEUTRALS]
    if not non_neutral:
        return 92.0
    unique = set(non_neutral)
    if len(unique) == 1:
        return 90.0
    if len(unique) == 2:
        return 82.0
    if len(unique) == 3:
        return 68.0
    return 48.0


def occasion_score(items: list[dict[str, Any]], occasion: str) -> float:
    words = _words(items)
    occasion = occasion.lower()
    formal = sum(word in words for word in FORMAL_WORDS)
    casual = sum(word in words for word in CASUAL_WORDS)
    sport = sum(word in words for word in SPORT_WORDS)
    categories = {item.get("category") for item in items}
    has_dress = "Dress" in categories
    has_separates = {"Top", "Bottom"}.issubset(categories)
    event = sum(word in words for word in EVENT_WORDS)
    if occasion in {"interview", "meeting", "office", "work"}:
        # A generic "Dress" label does not establish professional formality.
        # Business occasions prefer tailored separates; dresses qualify only
        # when their metadata explicitly identifies a work-appropriate shape.
        professional = sum(word in words for word in PROFESSIONAL_WORDS)
        professional_dress = has_dress and any(
            phrase in words for phrase in PROFESSIONAL_DRESS_WORDS
        )
        score = 52 + professional * 10 - casual * 8
        if has_separates:
            score += 15
        if "Outerwear" in categories and any(
            word in words for word in ("blazer", "tailored", "structured")
        ):
            score += 8
        if has_dress:
            score += 12 if professional_dress else -22
        return max(0.0, min(100.0, score))
    if occasion in {"wedding", "formal"}:
        # Weddings need an event-level signal. A plain everyday top/trouser
        # combination must not outrank a dress, suit, or festive garment just
        # because the user has worn it before.
        if has_dress:
            score = 82 + min(18, event * 6 + formal * 3)
        elif event or formal >= 2:
            score = 66 + min(28, event * 8 + formal * 6)
        else:
            score = 32 + formal * 8 - casual * 5
        return max(0.0, min(100.0, score))
    if occasion in {"gym", "workout", "sport"}:
        return min(100.0, 55 + sport * 15 - formal * 5)
    if occasion == "date":
        date_signal = sum(word in words for word in DATE_WORDS)
        has_outerwear = any(item.get("category") == "Outerwear" for item in items)
        has_accessory = any(item.get("category") == "Accessory" for item in items)
        if has_dress:
            score = 90 + min(10, date_signal * 4)
        elif date_signal or event:
            score = 76 + min(16, date_signal * 5 + event * 3)
        else:
            score = 56 + formal * 4 - casual * 3
        score += (4 if has_outerwear else 0) + (4 if has_accessory else 0)
        return max(0.0, min(100.0, score))
    if occasion in {"party", "festival"}:
        if has_dress:
            score = 86 + min(14, event * 5)
        elif event:
            score = 74 + min(22, event * 6)
        else:
            score = 40 + formal * 4 - casual * 3
        return max(0.0, min(100.0, score))
    if occasion == "travel":
        travel = sum(word in words for word in TRAVEL_WORDS)
        uncomfortable = sum(word in words for word in ("heels", "pumps", "bodycon", "gown"))
        score = 68 + travel * 7 + (8 if has_separates else 0) - uncomfortable * 12
        return max(0.0, min(100.0, score))
    # Casual prioritises relaxed separates while still allowing an easy dress.
    score = 70 + casual * 7 + (8 if has_separates else 0) + (3 if has_dress else 0)
    return max(0.0, min(100.0, score))


def weather_score(
    items: list[dict[str, Any]],
    temperature: float,
    condition: str,
) -> float:
    words = _words(items)
    score = 85.0
    if temperature >= 30:
        if any(word in words for word in ("coat", "wool", "fleece", "sweater", "jacket")):
            score -= 30
        if any(word in words for word in ("shorts", "t-shirt", "dress", "sandals")):
            score += 10
    elif temperature <= 15:
        if any(word in words for word in ("coat", "jacket", "sweater", "knit", "boots")):
            score += 12
        else:
            score -= 18
    if any(value in condition.lower() for value in ("rain", "drizzle", "storm")):
        if any(word in words for word in ("sandals", "suede", "slippers")):
            score -= 22
    return max(0.0, min(100.0, score))


def preference_score(
    items: list[dict[str, Any]],
    preferences: dict[str, Any],
) -> float:
    colors = {item["color_name"].lower() for item in items}
    words = _words(items)
    preferred_colors = {value.lower() for value in preferences["preferred_colors"]}
    avoided_colors = {value.lower() for value in preferences["avoided_colors"]}
    preferred_styles = {value.lower() for value in preferences["preferred_styles"]}
    disliked_styles = {value.lower() for value in preferences["disliked_styles"]}
    score = 70.0
    score += 8 * len(colors & preferred_colors)
    score -= 18 * len(colors & avoided_colors)
    score += 6 * sum(style in words for style in preferred_styles)
    score -= 15 * sum(style in words for style in disliked_styles)
    fit = (preferences.get("fit_preference") or "").lower()
    if fit and any((item.get("fit") or "").lower() == fit for item in items):
        score += 8
    return max(0.0, min(100.0, score))


def feedback_score(user_id: str, item_ids: list[str]) -> float:
    records = rows(
        "SELECT item_ids, action, rating FROM feedback WHERE user_id = ? ORDER BY created_at DESC LIMIT 100",
        (user_id,),
    )
    signal: dict[str, float] = defaultdict(float)
    action_value = {"save": 7, "wear": 10, "like": 8, "skip": -5, "dislike": -10}
    for record in records:
        for item_id in json.loads(record["item_ids"]):
            signal[item_id] += action_value.get(record["action"], 0)
            if record["rating"]:
                signal[item_id] += (record["rating"] - 3) * 3
    if not item_ids:
        return 50.0
    return max(0.0, min(100.0, 50 + sum(signal[item] for item in item_ids) / len(item_ids)))


def _candidates(items: list[dict[str, Any]], limit: int = 750) -> list[list[dict[str, Any]]]:
    groups: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for item in items:
        groups[item["category"]].append(item)
    for category in groups:
        groups[category] = groups[category][:16]

    candidates: list[list[dict[str, Any]]] = []
    footwear = groups["Footwear"] or [None]
    accessories = [None, *groups["Accessory"][:6]]
    outerwear = [None, *groups["Outerwear"][:5]]

    for dress, shoe, outer, accessory in itertools.product(
        groups["Dress"], footwear, outerwear, accessories
    ):
        candidate = [item for item in (dress, shoe, outer, accessory) if item]
        candidates.append(candidate)
        if len(candidates) >= limit:
            return candidates

    for top, bottom, shoe, outer, accessory in itertools.product(
        groups["Top"], groups["Bottom"], footwear, outerwear, accessories
    ):
        candidate = [item for item in (top, bottom, shoe, outer, accessory) if item]
        candidates.append(candidate)
        if len(candidates) >= limit:
            break
    return candidates


def _explanation(
    items: list[dict[str, Any]],
    occasion: str,
    total: int,
    scores: dict[str, float],
) -> str:
    names = ", ".join(
        f"{item['color_name']} {item['subcategory']}" for item in items
    )
    strongest = max(scores, key=scores.get)
    messages = {
        "color": "The palette is balanced and visually cohesive.",
        "occasion": f"The silhouettes align well with a {occasion} setting.",
        "weather": "The garments suit the supplied weather conditions.",
        "preference": "The selection reflects your saved colors and style preferences.",
        "feedback": "Your previous saves and wears support these item choices.",
        "learned_preference": "Patterns learned from your feedback support this selection.",
        "novelty": "This combination avoids overusing your recently worn pieces.",
        "trend": "The look has elements aligned with current fashion signals.",
        "learned_compatibility": "SHIFT15M outfit patterns support how these pieces work together.",
    }
    return f"{names} form a complete outfit scoring {total}/100. {messages[strongest]}"


def _select_diverse(
    ranked: list[dict[str, Any]],
    limit: int,
) -> list[dict[str, Any]]:
    """Greedily keep quality high while avoiding near-identical recommendations.

    The first result is always the highest-scoring outfit. Later results receive a
    temporary selection penalty when they reuse garments already present in the
    selected set. The original compatibility score is left unchanged so it stays
    meaningful in the API and UI.
    """
    if limit <= 0:
        return []

    remaining = list(ranked)
    selected: list[dict[str, Any]] = []
    while remaining and len(selected) < limit:
        if not selected:
            selected.append(remaining.pop(0))
            continue

        def diversified_score(candidate: dict[str, Any]) -> float:
            candidate_ids = set(candidate["item_ids"])
            maximum_jaccard = 0.0
            maximum_base_overlap = 0
            for chosen in selected:
                chosen_ids = set(chosen["item_ids"])
                union = candidate_ids | chosen_ids
                maximum_jaccard = max(
                    maximum_jaccard,
                    len(candidate_ids & chosen_ids) / len(union) if union else 0.0,
                )
                chosen_base_ids = {
                    item["item_id"]
                    for item in chosen["items"]
                    if item["category"] in {"Top", "Bottom", "Dress"}
                }
                candidate_base_ids = {
                    item["item_id"]
                    for item in candidate["items"]
                    if item["category"] in {"Top", "Bottom", "Dress"}
                }
                maximum_base_overlap = max(
                    maximum_base_overlap,
                    len(candidate_base_ids & chosen_base_ids),
                )
            return (
                candidate["compatibility_score"]
                - maximum_jaccard * 22
                - maximum_base_overlap * 8
            )

        best_index = max(
            range(len(remaining)),
            key=lambda index: (diversified_score(remaining[index]), -index),
        )
        selected.append(remaining.pop(best_index))
    return selected


def recommend(
    user_id: str,
    occasion: str,
    temperature: float,
    condition: str,
    limit: int,
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    wardrobe = list_items(user_id, available_only=True)
    candidates = _candidates(wardrobe)
    if not candidates:
        return [], summarize_agent_run(
            plan_recommendation(occasion, temperature, condition, False),
            0,
            0,
            False,
        )
    preferences = get_preferences(user_id)
    trend_context = current_fashion_trends("India")
    has_feedback = bool(rows("SELECT 1 FROM feedback WHERE user_id=? LIMIT 1", (user_id,)))
    plan = plan_recommendation(occasion, temperature, condition, has_feedback)
    owned_item_ids = {item["item_id"] for item in wardrobe}
    ranked: list[dict[str, Any]] = []
    rejected: list[dict[str, Any]] = []
    seen: set[tuple[str, ...]] = set()
    for items in candidates:
        item_ids = [item["item_id"] for item in items]
        key = tuple(sorted(item_ids))
        if key in seen:
            continue
        seen.add(key)
        scores = {
            "color": color_score(items),
            "occasion": occasion_score(items, occasion),
            "weather": weather_score(items, temperature, condition),
            "preference": preference_score(items, preferences),
            "feedback": feedback_score(user_id, item_ids),
            "learned_preference": learned_preference_score(user_id, items),
            "novelty": repetition_score(user_id, item_ids),
            "trend": trend_relevance(items, trend_context),
        }
        compatibility = learned_compatibility_score(items)
        if compatibility is not None:
            scores["learned_compatibility"] = compatibility
        critique = critique_candidate(
            items,
            owned_item_ids,
            scores["occasion"],
            scores["weather"],
            occasion,
        )
        rule_total = (
            scores["color"] * 0.18
            + scores["occasion"] * 0.18
            + scores["weather"] * 0.15
            + scores["preference"] * 0.15
            + scores["feedback"] * 0.10
            + scores["learned_preference"] * 0.15
            + scores["novelty"] * 0.05
            + scores["trend"] * 0.04
        )
        total = round(
            rule_total * 0.88 + compatibility * 0.12
            if compatibility is not None
            else rule_total
        )
        entry = {
            "item_ids": item_ids,
            "items": items,
            "compatibility_score": total,
            "component_scores": {key: round(value, 1) for key, value in scores.items()},
            "critic": critique,
        }
        (ranked if critique["passed"] else rejected).append(entry)
    revised = False
    if not ranked and rejected:
        # One bounded revision: retain ownership-safe, complete outfits and apply
        # an explicit penalty for the remaining contextual weakness.
        revised = True
        for entry in rejected:
            blocking = {"contains_unowned_item", "incomplete_base_outfit"}
            if not blocking.intersection(entry["critic"]["issues"]):
                entry["compatibility_score"] = max(0, entry["compatibility_score"] - 12)
                ranked.append(entry)
    ranked.sort(key=lambda entry: entry["compatibility_score"], reverse=True)
    result = []
    for entry in _select_diverse(ranked, limit):
        recommendation_id = f"rec_{uuid.uuid4().hex[:12]}"
        explanation = _explanation(
            entry["items"],
            occasion,
            entry["compatibility_score"],
            entry["component_scores"],
        )
        entry.update(
            recommendation_id=recommendation_id,
            explanation=explanation,
        )
        entry.pop("critic", None)
        with connection() as db:
            db.execute(
                """
                INSERT INTO recommendations(
                    recommendation_id, user_id, occasion, item_ids,
                    component_scores, total_score, explanation, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    recommendation_id,
                    user_id,
                    occasion,
                    json.dumps(entry["item_ids"]),
                    json.dumps(entry["component_scores"]),
                    entry["compatibility_score"],
                    explanation,
                    utc_now(),
                ),
            )
        result.append(entry)
    return result, summarize_agent_run(
        plan,
        len(candidates),
        len(ranked),
        revised,
    )


def save_feedback(data: dict[str, Any]) -> None:
    with connection() as db:
        db.execute(
            """
            INSERT INTO feedback(
                user_id, recommendation_id, item_ids, action, rating, created_at
            ) VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                data["user_id"],
                data.get("recommendation_id"),
                json.dumps(data["item_ids"]),
                data["action"],
                data.get("rating"),
                utc_now(),
            ),
        )

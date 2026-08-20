from services.recommendation_service import (
    _select_diverse,
    color_score,
    occasion_score,
    preference_score,
    weather_score,
)
from services.vision_service import map_category
from services.compatibility_service import learned_compatibility_score


def item(
    subcategory: str,
    color: str,
    category: str,
    **extra,
):
    return {
        "subcategory": subcategory,
        "color_name": color,
        "category": category,
        "garment_group": extra.get("garment_group", ""),
        "style_tags": extra.get("style_tags", []),
        "fit": extra.get("fit"),
    }


def test_hm_category_mapping():
    assert map_category("Blazer", "Garment Upper body") == "Outerwear"
    assert map_category("Dress", "Dresses Ladies") == "Dress"
    assert map_category("Sneakers", "Shoes") == "Footwear"
    assert map_category("Trousers", "Garment Lower body") == "Bottom"
    assert map_category("Trousers", "Jersey Fancy") == "Bottom"
    assert map_category("Underwear bottom", "Swimwear") == "Bottom"
    assert map_category("T-shirt", "Garment Upper body") == "Top"


def test_neutral_palette_scores_well():
    outfit = [
        item("Shirt", "White", "Top"),
        item("Trousers", "Black", "Bottom"),
        item("Loafers", "Brown", "Footwear"),
    ]
    assert color_score(outfit) >= 85


def test_formal_outfit_beats_casual_outfit_for_interview():
    formal = [
        item("Shirt", "White", "Top"),
        item("Trousers", "Black", "Bottom"),
        item("Loafers", "Brown", "Footwear"),
    ]
    casual = [
        item("T-shirt", "Red", "Top"),
        item("Shorts", "Blue", "Bottom"),
        item("Sneakers", "White", "Footwear"),
    ]
    assert occasion_score(formal, "interview") > occasion_score(casual, "interview")


def test_generic_dress_is_rejected_for_business_meeting():
    generic_dress = [
        item("Dress", "Dark Blue", "Dress", garment_group="Dresses Ladies"),
    ]

    assert occasion_score(generic_dress, "meeting") < 45


def test_tailored_separates_beat_generic_dress_for_meeting():
    tailored = [
        item("Shirt", "White", "Top", style_tags=["professional"]),
        item("Tailored trousers", "Navy", "Bottom"),
        item("Loafers", "Brown", "Footwear"),
    ]
    generic_dress = [item("Bodycon dress", "Black", "Dress")]

    assert occasion_score(tailored, "meeting") > occasion_score(generic_dress, "meeting")


def test_explicit_professional_dress_remains_eligible_for_meeting():
    professional_dress = [
        item("Tailored midi dress", "Navy", "Dress", style_tags=["workwear"]),
    ]

    assert occasion_score(professional_dress, "meeting") >= 45


def test_date_prefers_dress_over_plain_everyday_separates():
    dress = [item("Dress", "Black", "Dress")]
    everyday = [
        item("Cardigan", "Grey", "Top"),
        item("Trousers", "Dark Blue", "Bottom"),
    ]

    assert occasion_score(dress, "date") > occasion_score(everyday, "date")


def test_wedding_rejects_plain_everyday_separates_and_prefers_dress():
    dress = [item("Dress", "Purple", "Dress")]
    everyday = [
        item("Cardigan", "Grey", "Top"),
        item("Trousers", "Dark Blue", "Bottom"),
    ]

    assert occasion_score(everyday, "wedding") < 45
    assert occasion_score(dress, "wedding") > occasion_score(everyday, "wedding")


def test_party_prefers_fancy_look_over_plain_separates():
    fancy = [
        item("Cocktail dress", "Purple", "Dress", style_tags=["evening", "fancy"]),
    ]
    everyday = [
        item("Cardigan", "Grey", "Top"),
        item("Trousers", "Dark Blue", "Bottom"),
    ]

    assert occasion_score(fancy, "party") > occasion_score(everyday, "party")


def test_travel_prefers_comfortable_separates_over_evening_dress():
    comfortable = [
        item("Cotton T-shirt", "White", "Top", style_tags=["relaxed"]),
        item("Jeans", "Blue", "Bottom"),
        item("Sneakers", "White", "Footwear"),
    ]
    evening = [
        item("Evening gown", "Black", "Dress"),
        item("Heels", "Black", "Footwear"),
    ]

    assert occasion_score(comfortable, "travel") > occasion_score(evening, "travel")


def test_hot_weather_penalizes_heavy_outerwear():
    light = [item("T-shirt", "White", "Top"), item("Shorts", "Blue", "Bottom")]
    heavy = [item("Wool Coat", "Black", "Outerwear")]
    assert weather_score(light, 35, "Clear") > weather_score(heavy, 35, "Clear")


def test_saved_color_preferences_affect_score():
    preferences = {
        "preferred_colors": ["Navy"],
        "avoided_colors": ["Orange"],
        "preferred_styles": [],
        "disliked_styles": [],
        "fit_preference": None,
    }
    liked = [item("Shirt", "Navy", "Top")]
    avoided = [item("Shirt", "Orange", "Top")]
    assert preference_score(liked, preferences) > preference_score(avoided, preferences)


def test_shift15m_model_scores_supported_outfit_pair():
    score = learned_compatibility_score([
        item("Shirt", "White", "Top"),
        item("Trousers", "Black", "Bottom"),
    ])
    assert score is not None
    assert 0 <= score <= 100


def test_recommendation_selection_returns_distinct_combinations():
    def candidate(score, *pieces):
        items = [
            {"item_id": item_id, "category": category}
            for item_id, category in pieces
        ]
        return {
            "item_ids": [piece[0] for piece in pieces],
            "items": items,
            "compatibility_score": score,
        }

    ranked = [
        candidate(92, ("top-1", "Top"), ("bottom-1", "Bottom")),
        candidate(91, ("top-1", "Top"), ("bottom-2", "Bottom")),
        candidate(88, ("top-2", "Top"), ("bottom-2", "Bottom")),
    ]

    selected = _select_diverse(ranked, 3)

    assert selected[0]["item_ids"] == ["top-1", "bottom-1"]
    assert selected[1]["item_ids"] == ["top-2", "bottom-2"]
    assert len(selected) == 3

from services.recommendation_service import (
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

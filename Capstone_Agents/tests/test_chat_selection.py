from services.app_service import _select_chat_suggestion


def suggestion(score, *items):
    return {
        "compatibility_score": score,
        "item_ids": [value[0] for value in items],
        "items": [
            {
                "item_id": item_id,
                "color_name": color,
                "subcategory": name,
                "category": "Dress" if "dress" in name.lower() else (
                    "Bottom" if "trouser" in name.lower() else "Top"
                ),
                "seasons": seasons,
                "style_tags": [],
            }
            for item_id, color, name, seasons in items
        ],
    }


def test_chat_uses_another_outfit_instead_of_repeating_last_one():
    black_dress = suggestion(91, ("dress-black", "Black", "Dress", ["all"]))
    blue_dress = suggestion(86, ("dress-blue", "Blue", "Dress", ["all"]))

    selected = _select_chat_suggestion(
        [black_dress, blue_dress],
        "Show me another option for a date",
        [{"dress-black"}],
    )

    assert selected["item_ids"] == ["dress-blue"]


def test_chat_respects_requested_color_before_base_rank():
    black_dress = suggestion(94, ("dress-black", "Black", "Dress", ["all"]))
    purple_dress = suggestion(80, ("dress-purple", "Purple", "Dress", ["all"]))

    selected = _select_chat_suggestion(
        [black_dress, purple_dress],
        "I want to wear purple",
        [],
    )

    assert selected["item_ids"] == ["dress-purple"]


def test_chat_prefers_summer_item_for_summery_request():
    wool_dress = suggestion(92, ("dress-wool", "Black", "Wool dress", ["winter"]))
    cotton_look = suggestion(
        82,
        ("top-cotton", "White", "Cotton top", ["summer"]),
        ("bottom-linen", "Beige", "Linen trousers", ["summer"]),
    )

    selected = _select_chat_suggestion(
        [wool_dress, cotton_look],
        "I wanna wear something summery",
        [],
    )

    assert selected["item_ids"] == ["top-cotton", "bottom-linen"]


def test_date_request_prefers_dress_over_higher_scoring_plain_separates():
    separates = suggestion(
        95,
        ("top-grey", "Grey", "Fancy top", ["all"]),
        ("bottom-blue", "Blue", "Trousers", ["all"]),
    )
    date_dress = suggestion(82, ("dress-purple", "Purple", "Cocktail dress", ["all"]))

    selected = _select_chat_suggestion(
        [separates, date_dress],
        "Outfit for a date",
        [],
    )

    assert selected["item_ids"] == ["dress-purple"]


def test_skirt_request_keeps_skirt_and_selects_a_matching_top():
    trousers = suggestion(
        94,
        ("top-grey", "Grey", "Cardigan top", ["all"]),
        ("bottom-blue", "Blue", "Trousers", ["all"]),
    )
    skirt_look = suggestion(
        82,
        ("top-white", "White", "Blouse top", ["all"]),
        ("skirt-maroon", "Maroon", "A-line skirt", ["all"]),
    )

    selected = _select_chat_suggestion(
        [trousers, skirt_look],
        "I want to wear a skirt",
        [],
    )

    assert selected["item_ids"] == ["top-white", "skirt-maroon"]

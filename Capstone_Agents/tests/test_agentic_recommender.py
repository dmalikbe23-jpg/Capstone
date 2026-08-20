from services.agentic_recommender import critique_candidate, plan_recommendation


def test_planner_selects_context_and_memory_tools():
    plan = plan_recommendation("meeting", 18, "Rain", has_feedback=True)

    assert plan["intent"] == "outfit_recommendation"
    assert "weather_context" in plan["tools"]
    assert "preference_memory" in plan["tools"]
    assert plan["max_revision_rounds"] == 1


def test_critic_rejects_incomplete_or_unowned_outfits():
    top = {"item_id": "top-1", "category": "Top"}
    incomplete = critique_candidate([top], {"top-1"}, 80, 80)
    unowned = critique_candidate(
        [top, {"item_id": "bottom-2", "category": "Bottom"}],
        {"top-1"},
        80,
        80,
    )

    assert incomplete["passed"] is False
    assert "incomplete_base_outfit" in incomplete["issues"]
    assert unowned["passed"] is False
    assert "contains_unowned_item" in unowned["issues"]


def test_date_critic_rejects_plain_look_but_accepts_date_ready_look():
    plain = [
        {"item_id": "top-1", "category": "Top"},
        {"item_id": "bottom-1", "category": "Bottom"},
    ]
    dress = [{"item_id": "dress-1", "category": "Dress"}]

    rejected = critique_candidate(plain, {"top-1", "bottom-1"}, 60, 85, "date")
    accepted = critique_candidate(dress, {"dress-1"}, 90, 85, "date")

    assert rejected["passed"] is False
    assert "weak_occasion_match" in rejected["issues"]
    assert accepted["passed"] is True

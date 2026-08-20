import os
import tempfile
from io import BytesIO

os.environ["AURA_DATABASE_PATH"] = str(
    (tempfile.mkdtemp(prefix="aura-test-") + "/test.db")
)
os.environ["AURA_UPLOAD_DIR"] = tempfile.mkdtemp(prefix="aura-uploads-")

from fastapi.testclient import TestClient
from PIL import Image

from main import app
from services.vision_service import vision_service


def image_bytes() -> bytes:
    buffer = BytesIO()
    Image.new("RGB", (64, 64), (230, 230, 230)).save(buffer, format="JPEG")
    return buffer.getvalue()


def prediction(product: str, garment: str, color: str, category: str):
    def value(label: str):
        return {
            "label": label,
            "confidence": 0.95,
            "top_3": [{"label": label, "confidence": 0.95}],
        }

    return {
        "product_type": value(product),
        "garment_group": value(garment),
        "color_group": value(color),
        "category": category,
    }


def test_complete_wardrobe_recommendation_flow(monkeypatch):
    predictions = iter(
        [
            prediction("Shirt", "Garment Upper body", "White", "Top"),
            prediction("Trousers", "Garment Lower body", "Black", "Bottom"),
            prediction("Sneakers", "Shoes", "White", "Footwear"),
        ]
    )
    monkeypatch.setattr(vision_service, "predict", lambda _: next(predictions))

    with TestClient(app) as client:
        preference = client.put(
            "/users/user-test/preferences",
            json={
                "preferred_colors": ["Black", "White"],
                "preferred_styles": ["Minimal"],
            },
        )
        assert preference.status_code == 200

        for _ in range(3):
            response = client.post(
                "/wardrobe/upload",
                data={"user_id": "user-test"},
                files={"file": ("item.jpg", image_bytes(), "image/jpeg")},
            )
            assert response.status_code == 201, response.text

        wardrobe = client.get("/wardrobe/user-test")
        assert wardrobe.status_code == 200
        assert len(wardrobe.json()) == 3

        recommendation = client.post(
            "/recommend",
            json={
                "user_id": "user-test",
                "occasion": "meeting",
                "temperature_c": 24,
                "condition": "Clear",
            },
        )
        assert recommendation.status_code == 200, recommendation.text
        result = recommendation.json()["recommendations"][0]
        assert len(result["item_ids"]) == 3
        assert 0 <= result["compatibility_score"] <= 100
        trace = recommendation.json()["agent_trace"]
        assert trace["plan"]["intent"] == "outfit_recommendation"
        assert "fashion_critic" in trace["plan"]["tools"]
        assert "owned_items_only" in trace["guardrails"]

        feedback = client.post(
            "/feedback",
            json={
                "user_id": "user-test",
                "recommendation_id": result["recommendation_id"],
                "item_ids": result["item_ids"],
                "action": "wear",
            },
        )
        assert feedback.status_code == 201


def test_real_account_profile_marketplace_and_chat():
    with TestClient(app) as client:
        seller = client.post(
            "/auth/signup",
            json={"full_name": "Real Seller", "email": "seller@example.com", "password": "secure-pass-123"},
        )
        assert seller.status_code == 201, seller.text
        seller_auth = {"Authorization": f"Bearer {seller.json()['token']}"}

        profile = client.patch(
            "/users/me",
            headers=seller_auth,
            json={"location": "Delhi", "stylePreferences": ["minimalist"], "profileComplete": True},
        )
        assert profile.status_code == 200
        assert profile.json()["location"] == "Delhi"

        product = client.post(
            "/marketplace/products",
            headers=seller_auth,
            json={
                "title": "Real Jacket", "price": 1499, "image_urls": ["https://example.com/jacket.jpg"],
                "category": "outerwear", "condition": "good", "description": "One owner jacket",
            },
        )
        assert product.status_code == 201, product.text

        buyer = client.post(
            "/auth/signup",
            json={"full_name": "Real Buyer", "email": "buyer@example.com", "password": "secure-pass-456"},
        )
        buyer_auth = {"Authorization": f"Bearer {buyer.json()['token']}"}
        order = client.post(
            "/marketplace/orders",
            headers=buyer_auth,
            json={"product_ids": [product.json()["id"]]},
        )
        assert order.status_code == 201, order.text

        message = client.post("/chat/messages", headers=buyer_auth, json={"content": "What should I wear?"})
        assert message.status_code == 201
        assert message.json()["content"].strip()

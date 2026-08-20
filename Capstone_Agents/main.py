from __future__ import annotations

import os
import uuid
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from contracts.api_schemas import (
    ClothingItemResponse,
    ClothingItemUpdate,
    FeedbackRequest,
    PreferenceUpdate,
    RecommendationRequest,
    RecommendationResponse,
    SignupRequest,
    LoginRequest,
    ProfileUpdate,
    OrderRequest,
    ChatRequest,
    ProductCreate,
    PostCreate,
)
from database import ensure_user, init_database
from services.preference_service import get_preferences, save_preferences
from services.recommendation_service import recommend, save_feedback
from services.vision_service import vision_service
from services.style_analysis_service import analyze_style
from services.purchase_impact_service import analyze_purchase_impact
from services.trend_service import current_fashion_trends
from services.compatibility_service import compatibility_model_status
from services.wardrobe_service import (
    create_item,
    delete_item,
    get_item,
    list_items,
    update_item,
)
from settings import settings
from services.app_service import (
    chat,
    chat_history,
    create_order,
    create_post,
    create_product,
    get_user,
    list_products,
    login,
    logout,
    session_user,
    signup,
    seller_dashboard,
    social_feed,
    toggle_follow,
    toggle_like,
    update_user,
)


ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp"}


def current_auth(
    authorization: str | None = Header(default=None),
) -> tuple[dict, str]:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Authentication required.")
    token = authorization.removeprefix("Bearer ").strip()
    user = session_user(token)
    if not user:
        raise HTTPException(401, "Session expired or invalid.")
    return user, token


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_database()
    yield


app = FastAPI(
    title="AURA Personalized Wardrobe API",
    version="2.0.0",
    description="CNN-powered wardrobe recognition and personalized outfit ranking.",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.allowed_origins),
    allow_credentials=settings.allowed_origins != ("*",),
    allow_methods=["*"],
    allow_headers=["*"],
)
settings.upload_dir.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.upload_dir), name="uploads")


@app.get("/health")
def health() -> dict[str, object]:
    return {
        "status": "ok",
        "model_present": settings.model_path.is_file(),
        "metadata_present": settings.metadata_path.is_file(),
        "model_loaded": vision_service._model is not None,
    }


@app.post("/auth/signup", status_code=201)
def auth_signup(payload: SignupRequest) -> dict:
    try:
        user, token = signup(payload.full_name, payload.email, payload.password)
        return {"user": user, "token": token}
    except ValueError as exc:
        raise HTTPException(409, str(exc)) from exc


@app.post("/auth/login")
def auth_login(payload: LoginRequest) -> dict:
    try:
        user, token = login(payload.email, payload.password)
        return {"user": user, "token": token}
    except ValueError as exc:
        raise HTTPException(401, str(exc)) from exc


@app.get("/auth/me")
def auth_me(auth: tuple[dict, str] = Depends(current_auth)) -> dict:
    return auth[0]


@app.post("/auth/logout", status_code=204)
def auth_logout(auth: tuple[dict, str] = Depends(current_auth)) -> None:
    logout(auth[1])


@app.patch("/users/me")
def patch_profile(
    payload: ProfileUpdate,
    auth: tuple[dict, str] = Depends(current_auth),
) -> dict:
    return update_user(auth[0]["id"], payload.model_dump(exclude_unset=True))


@app.get("/users/{user_id}")
def public_profile(user_id: str) -> dict:
    try:
        return get_user(user_id)
    except KeyError as exc:
        raise HTTPException(404, "User not found.") from exc


@app.get("/marketplace/products")
def marketplace_products() -> list[dict]:
    return list_products()


@app.post("/marketplace/products", status_code=201)
def marketplace_create_product(
    payload: ProductCreate,
    auth: tuple[dict, str] = Depends(current_auth),
) -> dict:
    return create_product(auth[0]["id"], payload.model_dump())


@app.get("/marketplace/products/{product_id}")
def marketplace_product(product_id: str) -> dict:
    products = [product for product in list_products() if product["id"] == product_id]
    if not products:
        raise HTTPException(404, "Product not found.")
    return products[0]


@app.post("/marketplace/orders", status_code=201)
def marketplace_order(
    payload: OrderRequest,
    auth: tuple[dict, str] = Depends(current_auth),
) -> dict:
    try:
        return {"order_ids": create_order(auth[0]["id"], payload.product_ids)}
    except KeyError as exc:
        raise HTTPException(409, "A product is unavailable.") from exc


@app.get("/marketplace/seller")
def marketplace_seller(auth: tuple[dict, str] = Depends(current_auth)) -> dict:
    return seller_dashboard(auth[0]["id"])


@app.get("/social/feed")
def read_social_feed(auth: tuple[dict, str] = Depends(current_auth)) -> list[dict]:
    return social_feed(auth[0]["id"])


@app.post("/social/posts", status_code=201)
def social_create_post(
    payload: PostCreate,
    auth: tuple[dict, str] = Depends(current_auth),
) -> dict:
    return create_post(auth[0]["id"], payload.model_dump())


@app.post("/social/posts/{post_id}/like")
def social_like(post_id: str, auth: tuple[dict, str] = Depends(current_auth)) -> dict:
    return {"liked": toggle_like(auth[0]["id"], post_id)}


@app.post("/social/users/{user_id}/follow")
def social_follow(user_id: str, auth: tuple[dict, str] = Depends(current_auth)) -> dict:
    try:
        return {"following": toggle_follow(auth[0]["id"], user_id)}
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc


@app.get("/weather")
def current_weather(city: str) -> dict:
    if not os.getenv("OPENWEATHER_API_KEY"):
        raise HTTPException(503, "OPENWEATHER_API_KEY is not configured.")
    from tools.weather_tool import get_weather

    result = get_weather(city)
    return {
        "temperature": result.temperature,
        "condition": result.condition,
        "location": result.city,
        "icon": "partly-sunny",
    }


@app.get("/chat/messages")
def messages(
    session_id: str = "legacy",
    auth: tuple[dict, str] = Depends(current_auth),
) -> list[dict]:
    return chat_history(auth[0]["id"], session_id)


@app.get("/wardrobe/style-analysis")
def style_analysis(auth: tuple[dict, str] = Depends(current_auth)) -> dict:
    return analyze_style(auth[0]["id"])


@app.post("/wardrobe/purchase-impact")
async def purchase_impact(
    file: UploadFile = File(...),
    auth: tuple[dict, str] = Depends(current_auth),
) -> dict:
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(415, "Only JPEG, PNG, and WebP images are accepted.")
    content = await file.read(settings.max_upload_bytes + 1)
    if len(content) > settings.max_upload_bytes:
        raise HTTPException(413, "Image is larger than the configured upload limit.")
    suffix = {
        "image/jpeg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp",
    }[file.content_type]
    path = settings.upload_dir / f"purchase-{uuid.uuid4().hex}{suffix}"
    path.write_bytes(content)
    try:
        prediction = vision_service.predict(path)
        return analyze_purchase_impact(auth[0]["id"], prediction)
    except Exception as exc:
        raise HTTPException(500, f"Purchase analysis failed: {exc}") from exc
    finally:
        path.unlink(missing_ok=True)


@app.post("/chat/messages", status_code=201)
def send_message(
    payload: ChatRequest,
    auth: tuple[dict, str] = Depends(current_auth),
) -> dict:
    return chat(auth[0]["id"], payload.content, payload.session_id)


@app.put("/users/{user_id}/preferences")
def put_preferences(user_id: str, payload: PreferenceUpdate) -> dict:
    return save_preferences(user_id, payload.model_dump())


@app.get("/users/{user_id}/preferences")
def read_preferences(user_id: str) -> dict:
    return get_preferences(user_id)


@app.post("/wardrobe/upload", response_model=ClothingItemResponse, status_code=201)
async def upload_clothing(
    user_id: str = Form(..., min_length=1, max_length=100),
    file: UploadFile = File(...),
) -> dict:
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(415, "Only JPEG, PNG, and WebP images are accepted.")
    content = await file.read(settings.max_upload_bytes + 1)
    if len(content) > settings.max_upload_bytes:
        raise HTTPException(413, "Image is larger than the configured upload limit.")
    suffix = {
        "image/jpeg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp",
    }[file.content_type]
    path = settings.upload_dir / f"{uuid.uuid4().hex}{suffix}"
    path.write_bytes(content)
    try:
        prediction = vision_service.predict(path)
        return create_item(user_id, path, prediction)
    except Exception as exc:
        path.unlink(missing_ok=True)
        raise HTTPException(500, f"Image analysis failed: {exc}") from exc


@app.get("/wardrobe/{user_id}", response_model=list[ClothingItemResponse])
def wardrobe(user_id: str, available_only: bool = False) -> list[dict]:
    ensure_user(user_id)
    return list_items(user_id, available_only)


@app.get("/wardrobe/{user_id}/{item_id}", response_model=ClothingItemResponse)
def wardrobe_item(user_id: str, item_id: str) -> dict:
    try:
        return get_item(user_id, item_id)
    except KeyError as exc:
        raise HTTPException(404, "Clothing item not found.") from exc


@app.patch("/wardrobe/{user_id}/{item_id}", response_model=ClothingItemResponse)
def patch_wardrobe_item(
    user_id: str,
    item_id: str,
    payload: ClothingItemUpdate,
) -> dict:
    try:
        return update_item(user_id, item_id, payload.model_dump(exclude_unset=True))
    except KeyError as exc:
        raise HTTPException(404, "Clothing item not found.") from exc


@app.delete("/wardrobe/{user_id}/{item_id}", status_code=204)
def remove_wardrobe_item(user_id: str, item_id: str) -> None:
    try:
        path = delete_item(user_id, item_id)
        path.unlink(missing_ok=True)
    except KeyError as exc:
        raise HTTPException(404, "Clothing item not found.") from exc


def _weather(payload: RecommendationRequest) -> tuple[float, str, str | None]:
    if payload.temperature_c is not None:
        return payload.temperature_c, payload.condition or "Unknown", payload.city
    if payload.city and os.getenv("OPENWEATHER_API_KEY"):
        from tools.weather_tool import get_weather

        weather = get_weather(payload.city)
        return weather.temperature, weather.condition, weather.city
    return 25.0, payload.condition or "Unknown", payload.city


@app.get("/trends/current")
def live_fashion_trends(
    region: str = "India",
    refresh: bool = False,
    auth: tuple[dict, str] = Depends(current_auth),
) -> dict:
    return current_fashion_trends(region, force=refresh)


@app.get("/models/compatibility/status")
def compatibility_status() -> dict:
    """Expose model readiness without leaking weights or local data."""
    return compatibility_model_status()


@app.post("/recommend", response_model=RecommendationResponse)
def outfit_recommendations(payload: RecommendationRequest) -> dict:
    temperature, condition, city = _weather(payload)
    recommendations, agent_trace = recommend(
        payload.user_id,
        payload.occasion,
        temperature,
        condition,
        payload.limit,
    )
    if not recommendations:
        raise HTTPException(
            422,
            "Not enough wardrobe items. Upload a dress, or at least a top and bottom.",
        )
    return {
        "user_id": payload.user_id,
        "occasion": payload.occasion,
        "weather": {
            "city": city,
            "temperature_c": temperature,
            "condition": condition,
        },
        "recommendations": recommendations,
        "agent_trace": agent_trace,
    }


@app.post("/feedback", status_code=201)
def feedback(payload: FeedbackRequest) -> dict[str, str]:
    ensure_user(payload.user_id)
    if payload.action == "rate" and payload.rating is None:
        raise HTTPException(422, "A rating from 1 to 5 is required for action=rate.")
    save_feedback(payload.model_dump())
    return {"status": "saved"}


@app.get("/activity/wear-logs")
def wear_logs(auth: tuple[dict, str] = Depends(current_auth)) -> list[dict]:
    from database import rows

    records = rows(
        """SELECT feedback_id,item_ids,created_at FROM feedback
           WHERE user_id=? AND action='wear' ORDER BY created_at DESC""",
        (auth[0]["id"],),
    )
    return [
        {
            "id": str(item["feedback_id"]),
            "outfitName": f"Outfit with {len(__import__('json').loads(item['item_ids']))} items",
            "date": item["created_at"],
        }
        for item in records
    ]


@app.get("/")
def root() -> dict[str, str]:
    return {
        "name": "AURA Personalized Wardrobe API",
        "version": "2.0.0",
        "docs": "/docs",
    }

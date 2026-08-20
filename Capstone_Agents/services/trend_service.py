from __future__ import annotations

import json
import logging
import os
import re
from datetime import datetime, timedelta, timezone
from threading import Lock
from typing import Any

from google import genai
from google.genai import types
from settings import settings


_cache: dict[str, dict[str, Any]] = {}
_lock = Lock()
CACHE_TTL = timedelta(hours=12)
LOGGER = logging.getLogger(__name__)


def _read_disk_cache() -> dict[str, dict[str, Any]]:
    try:
        payload = json.loads(settings.trend_cache_path.read_text("utf-8"))
        return payload if isinstance(payload, dict) else {}
    except (FileNotFoundError, json.JSONDecodeError, OSError):
        return {}


def _write_disk_cache() -> None:
    try:
        settings.trend_cache_path.parent.mkdir(parents=True, exist_ok=True)
        temporary = settings.trend_cache_path.with_suffix(".tmp")
        temporary.write_text(json.dumps(_cache, indent=2), encoding="utf-8")
        temporary.replace(settings.trend_cache_path)
    except OSError:
        # Trend context is optional; a cache write must never block outfits.
        pass


def _fallback(region: str) -> dict[str, Any]:
    return {
        "region": region,
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "fresh": False,
        "trends": [],
        "sources": [],
        "note": "Live trend grounding is temporarily unavailable; personal style and wardrobe compatibility remain active.",
    }


def _json_object(text: str) -> dict[str, Any]:
    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", text.strip(), flags=re.I)
    start, end = cleaned.find("{"), cleaned.rfind("}")
    if start < 0 or end <= start:
        raise ValueError("No JSON object in grounded response.")
    return json.loads(cleaned[start:end + 1])


def current_fashion_trends(region: str = "India", force: bool = False) -> dict[str, Any]:
    if not _cache:
        _cache.update(_read_disk_cache())
    region = region.strip()[:80] or "India"
    now = datetime.now(timezone.utc)
    cached = _cache.get(region.lower())
    if cached and not force:
        generated = datetime.fromisoformat(cached["generatedAt"])
        if now - generated < CACHE_TTL:
            return cached

    key = os.getenv("GEMINI_API_KEY", "").strip()
    if not key or os.getenv("PYTEST_CURRENT_TEST"):
        return cached or _fallback(region)

    with _lock:
        cached = _cache.get(region.lower())
        if cached and not force:
            generated = datetime.fromisoformat(cached["generatedAt"])
            if now - generated < CACHE_TTL:
                return cached
        prompt = f"""
Use Google Search to identify fashion trends that are CURRENT today for {region}.
Prefer recent runway reporting, retailer/search trend data, and established fashion
publications. Separate durable trends from one-off hype. Return ONLY valid JSON:
{{
  "trends": [
    {{
      "name": "short trend name",
      "categories": ["Top", "Bottom", "Dress", "Footwear", "Outerwear", "Accessory"],
      "colors": ["normalized color names"],
      "keywords": ["garment or style keywords"],
      "reason": "one concise evidence-based sentence"
    }}
  ],
  "sources": ["source name and publication date"]
}}
Return 5 to 8 wearable trends. Do not recommend buying anything.
"""
        try:
            client = genai.Client(api_key=key)
            response = client.models.generate_content(
                model=os.getenv(
                    "GEMINI_TRENDS_MODEL",
                    os.getenv("GEMINI_MODEL", "gemini-3.1-flash-lite"),
                ),
                contents=prompt,
                config=types.GenerateContentConfig(
                    tools=[types.Tool(google_search=types.GoogleSearch())],
                    temperature=0.2,
                ),
            )
            payload = _json_object(response.text or "")
            result = {
                "region": region,
                "generatedAt": now.isoformat(),
                "fresh": True,
                "trends": payload.get("trends", [])[:8],
                "sources": payload.get("sources", [])[:10],
                "note": "Trends are supporting context, not rules. Personal fit, comfort and owned wardrobe remain more important.",
            }
            _cache[region.lower()] = result
            _write_disk_cache()
            return result
        except Exception:
            LOGGER.exception("Live grounded fashion trend retrieval failed")
            return cached or _fallback(region)


def trend_relevance(items: list[dict[str, Any]], trends: dict[str, Any]) -> float:
    entries = trends.get("trends") or []
    if not entries:
        return 50.0
    item_tokens = set()
    for item in items:
        item_tokens.update(
            {
                item.get("category", "").lower(),
                item.get("color_name", "").lower(),
                item.get("subcategory", "").lower(),
                *(tag.lower() for tag in item.get("style_tags", [])),
            }
        )
    matches = 0
    for trend in entries:
        tokens = {
            *(str(value).lower() for value in trend.get("categories", [])),
            *(str(value).lower() for value in trend.get("colors", [])),
            *(str(value).lower() for value in trend.get("keywords", [])),
        }
        if item_tokens.intersection(tokens):
            matches += 1
    return min(100.0, 45.0 + matches * 11.0)

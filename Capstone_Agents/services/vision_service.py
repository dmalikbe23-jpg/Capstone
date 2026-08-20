from __future__ import annotations

import json
import threading
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

from settings import settings


OUTERWEAR = {
    "Blazer", "Coat", "Jacket", "Outdoor Waistcoat", "Parka", "Vest jacket",
}
DRESSES = {"Dress", "Dungarees", "Garment Set", "Jumpsuit/Playsuit"}
BOTTOMS = {
    "Bikini bottom", "Leggings/Tights", "Outdoor trousers", "Shorts",
    "Skirt", "Swimwear bottom", "Trousers", "Underwear bottom",
}
FOOTWEAR_HINTS = {"Boots", "Flat shoe", "Heels", "Other shoe", "Sandals", "Slippers", "Sneakers"}
ACCESSORY_HINTS = {
    "Bag", "Backpack", "Belt", "Cap/peaked", "Earring", "Gloves",
    "Hair clip", "Hair string", "Hat/beanie", "Necklace", "Ring", "Scarf",
    "Sunglasses", "Tie", "Umbrella", "Wallet", "Watch",
}


def map_category(product_type: str, garment_group: str) -> str:
    if product_type in OUTERWEAR:
        return "Outerwear"
    if product_type in DRESSES or "dress" in product_type.lower():
        return "Dress"
    if product_type in BOTTOMS:
        return "Bottom"
    if product_type in FOOTWEAR_HINTS or garment_group == "Shoes":
        return "Footwear"
    if product_type in ACCESSORY_HINTS or garment_group in {"Accessories", "Bags", "Items and Equipments"}:
        return "Accessory"
    if garment_group in {"Garment Lower body", "Skirts"}:
        return "Bottom"
    return "Top"


class VisionService:
    def __init__(self) -> None:
        self._model: Any = None
        self._lock = threading.Lock()
        self.metadata = json.loads(settings.metadata_path.read_text(encoding="utf-8"))
        self.image_size = int(self.metadata["image_size"])

    def _load_model(self) -> Any:
        if self._model is None:
            with self._lock:
                if self._model is None:
                    import tensorflow as tf

                    self._model = tf.keras.models.load_model(
                        settings.model_path,
                        compile=False,
                    )
        return self._model

    def _decode(self, probabilities: np.ndarray, target: str) -> dict[str, Any]:
        labels = self.metadata["targets"][target]
        indexes = np.argsort(probabilities)[-3:][::-1]
        choices = [
            {"label": labels[int(index)], "confidence": float(probabilities[index])}
            for index in indexes
        ]
        return {
            "label": choices[0]["label"],
            "confidence": choices[0]["confidence"],
            "top_3": choices,
        }

    def predict(self, image_path: Path) -> dict[str, Any]:
        image = Image.open(image_path).convert("RGB")
        image = image.resize((self.image_size, self.image_size), Image.Resampling.LANCZOS)
        batch = np.expand_dims(np.asarray(image, dtype=np.float32), axis=0)
        raw = self._load_model().predict(batch, verbose=0)
        if not isinstance(raw, dict):
            names = ["color_group", "garment_group", "product_type"]
            raw = dict(zip(names, raw, strict=True))
        predictions = {
            name: self._decode(np.asarray(values)[0], name)
            for name, values in raw.items()
        }
        predictions["category"] = map_category(
            predictions["product_type"]["label"],
            predictions["garment_group"]["label"],
        )
        return predictions


vision_service = VisionService()

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from dotenv import load_dotenv


ROOT = Path(__file__).resolve().parent
load_dotenv(ROOT / ".env")


@dataclass(frozen=True)
class Settings:
    database_path: Path = Path(os.getenv("AURA_DATABASE_PATH", ROOT / "aura.db"))
    upload_dir: Path = Path(os.getenv("AURA_UPLOAD_DIR", ROOT / "uploads"))
    model_path: Path = Path(
        os.getenv(
            "AURA_MODEL_PATH",
            ROOT / "model_artifacts" / "fashion_cnn_final.keras",
        )
    )
    metadata_path: Path = Path(
        os.getenv(
            "AURA_METADATA_PATH",
            ROOT / "model_artifacts" / "fashion_cnn.metadata.json",
        )
    )
    compatibility_model_path: Path = Path(
        os.getenv(
            "AURA_COMPATIBILITY_MODEL_PATH",
            ROOT / "model_artifacts" / "shift15m_compatibility_safe.keras",
        )
    )
    compatibility_vocab_path: Path = Path(
        os.getenv(
            "AURA_COMPATIBILITY_VOCAB_PATH",
            ROOT / "model_artifacts" / "shift15m_subcategory_vocab.json",
        )
    )
    trend_cache_path: Path = Path(
        os.getenv(
            "AURA_TREND_CACHE_PATH",
            ROOT / "model_artifacts" / "fashion_trends.cache.json",
        )
    )
    max_upload_bytes: int = int(os.getenv("AURA_MAX_UPLOAD_BYTES", 10 * 1024 * 1024))
    allowed_origins: tuple[str, ...] = tuple(
        value.strip()
        for value in os.getenv("AURA_ALLOWED_ORIGINS", "*").split(",")
        if value.strip()
    )


settings = Settings()

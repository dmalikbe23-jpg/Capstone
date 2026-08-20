# AURA — Agentic Personalised Wardrobe Stylist

AURA is a full-stack, fashion-aware outfit recommendation system that recommends complete looks **only from clothes a user owns**. Users upload wardrobe photographs; a trained CNN identifies each garment, a learned SHIFT15M compatibility model evaluates garment combinations, and an agentic ranking pipeline adapts recommendations to occasion, weather, preferences, trends, feedback, and recent wear history.

> AURA is a capstone research prototype, not a calibrated professional-stylist service. Its scores are ranking signals rather than probabilities.

## Highlights

- Digital wardrobe with image upload, search, filtering, editing, availability, and deletion
- EfficientNetV2 CNN trained on 105,100 H&M images
- Multi-task predictions: 131 product types, 21 garment groups, and 50 colour groups
- Product-type validation accuracy of approximately 77.8%
- SHIFT15M pair-compatibility model trained on a temporal 50,000-outfit subset
- Compatibility test AUC 0.7747 and accuracy 70.19%
- Wardrobe-constrained candidate generation: dress looks or top-and-bottom combinations
- Context-aware scoring for colour, occasion, weather, preferences, feedback, novelty, trends, and learned compatibility
- Recency-aware preference memory with a 90-day half-life
- Agentic plan → generate → score → critique → bounded-revision workflow
- AI stylist chat, style analysis, wardrobe-gap analysis, and purchase-impact analysis
- Expo/React Native frontend and FastAPI/SQLite backend

## System architecture

```text
Wardrobe photo
     │
     ▼
EfficientNetV2 clothing CNN
     │ product type, garment group, colour, confidence
     ▼
Personal digital wardrobe
     │
     ├── Occasion + weather + preferences
     ├── Feedback + wear history + trend context
     └── SHIFT15M learned compatibility
     │
     ▼
Agentic candidate generation, scoring and critique
     │
     ▼
Ranked owned-item outfits + explanations + images
```

## Repository layout

```text
AURA-Full-App/
├── Capstone-App/       # Expo / React Native frontend
├── Capstone_Agents/    # FastAPI backend, agents, services, tests and models
└── README.md
```

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React Native, Expo, TypeScript, NativeWind |
| Backend | FastAPI, Python, Pydantic |
| Storage | SQLite and local image storage (development) |
| Vision | TensorFlow/Keras, EfficientNetV2 |
| Compatibility | TensorFlow/Keras, SHIFT15M metadata |
| Agent workflow | LangGraph-style bounded orchestration |
| Context | OpenWeather and optional grounded Gemini trend retrieval |
| Testing | Pytest, FastAPI TestClient |

## Recommendation signals

AURA produces candidates only from available wardrobe items and combines:

1. colour harmony;
2. occasion suitability;
3. weather suitability;
4. explicit user preferences;
5. exact-item feedback;
6. learned attribute and item-combination preferences;
7. repetition avoidance;
8. trend relevance; and
9. learned SHIFT15M compatibility.

Ownership and outfit-completeness rules remain hard guardrails outside the learned score.

## Local setup

### Prerequisites

- Python 3.11 recommended
- Node.js 20+ and npm
- Git

### 1. Clone

```bash
git clone https://github.com/dmalikbe23-jpg/Capstone.git
cd Capstone
```

### 2. Backend

```powershell
cd Capstone_Agents
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

Backend documentation: `http://127.0.0.1:8000/docs`

Compatibility health: `http://127.0.0.1:8000/models/compatibility/status`

### 3. Frontend

Open a second terminal:

```powershell
cd Capstone-App
npm install
Copy-Item .env.example .env
npx expo start --web --clear
```

Open the localhost URL printed by Expo, commonly `http://localhost:8081`.

## Environment variables

Use the included `.env.example` files. Never commit real keys.

Backend integrations are optional and fail safely:

- `OPENAI_API_KEY` — conversational stylist provider
- `GEMINI_API_KEY` — optional chat and grounded trend retrieval
- `OPENWEATHER_API_KEY` — live city weather
- `AURA_DATABASE_PATH` and `AURA_UPLOAD_DIR` — runtime storage
- `AURA_MODEL_PATH` and `AURA_METADATA_PATH` — CNN artifacts
- `AURA_COMPATIBILITY_MODEL_PATH` and `AURA_COMPATIBILITY_VOCAB_PATH` — compatibility artifacts

## Tests

```powershell
cd Capstone_Agents
python -m pytest -q
```

The current backend suite covers API flows, wardrobe rules, category mapping, agent guardrails, recommendation scoring, and SHIFT15M model inference.

## Model evaluation

| Model | Data | Result |
|---|---|---|
| Clothing CNN | 105,100 H&M product images | ~77.8% product-type validation accuracy |
| Compatibility model | 40k train / 5k validation / 5k later test outfits | AUC 0.7747, accuracy 70.19% |

The SHIFT15M split is temporal: older outfits train the model and later outfits test distribution shift. The exported taxonomy contains numeric IQON IDs, so the current backend conservatively marginalises predictions across validated broad garment families rather than inventing exact subcategory names.

## Known limitations

- User wardrobe photos differ from clean catalogue images, so CNN predictions may need manual correction.
- Compatibility training uses a resource-conscious 2019–2020 subset rather than the complete visual dataset.
- No virtual try-on or calibrated body-fit prediction is included.
- Trend retrieval requires available Gemini grounding quota; otherwise AURA uses a neutral fallback.
- Personalisation is feedback-weighted ranking, not automatic neural retraining after each action.
- SQLite and local uploads are development choices, not production infrastructure.
- Social login, verified email, cloud storage, monitoring, and expert fashion evaluation remain future work.

## Responsible use

- Uploaded wardrobe images remain local in the development configuration.
- Recommendations should support individual expression rather than enforce a single beauty standard.
- Do not expose `.env`, API keys, user databases, or uploaded images in source control.
- Revoke any credential accidentally shown in screenshots or chat logs before deployment.

## Project provenance

AURA combines and substantially extends the application structures originally explored in:

- [akarsh-dhingra/Capstone-App](https://github.com/akarsh-dhingra/Capstone-App)
- [sana1H/Capstone_Agents](https://github.com/sana1H/Capstone_Agents)

The integrated wardrobe backend, trained-model pipeline, recommendation engine, personalisation, safety fallbacks, model evaluation, and frontend/backend connection were developed for the AURA capstone. Refer to the included license files and upstream repositories for applicable licensing terms.

## Future work

- visual outfit compatibility with FashionCLIP or a set transformer;
- expert pairwise outfit labels and ranking evaluation;
- structured feedback such as “too formal”, “bad fit”, or “replace this item”;
- current fashion RAG with dated, regional, cited sources;
- PostgreSQL, object storage, OAuth, HTTPS, monitoring, and CI/CD; and
- optional garment segmentation, outfit collage, and virtual try-on.


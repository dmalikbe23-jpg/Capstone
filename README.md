# AURA — Agentic Personalised Wardrobe Stylist

<p align="center"><strong>Turn the clothes you already own into context-aware, personalised outfits.</strong></p>

<p align="center">
  <img alt="Python" src="https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white">
  <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white">
  <img alt="TensorFlow" src="https://img.shields.io/badge/TensorFlow-2.21-FF6F00?logo=tensorflow&logoColor=white">
  <img alt="Expo" src="https://img.shields.io/badge/Expo-57-000020?logo=expo&logoColor=white">
  <img alt="React Native" src="https://img.shields.io/badge/React_Native-0.86-61DAFB?logo=react&logoColor=black">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white">
</p>

AURA is a full-stack, fashion-aware wardrobe recommendation system. Users upload photographs of clothes they own; a trained multi-task CNN identifies each garment, a SHIFT15M compatibility model evaluates combinations, and a bounded agentic pipeline ranks complete outfits using occasion, weather, preferences, feedback, wear history, and optional current-trend context.

The central rule is simple: **AURA recommends from the authenticated user's available wardrobe—not from imaginary or unowned products.**

> [!IMPORTANT]
> AURA is a capstone research prototype. Scores are ranking signals, not calibrated probabilities or guarantees of professional stylist agreement. It does not provide virtual try-on, exact fit, drape, or body-shape prediction.

## Contents

- [Why AURA?](#why-aura)
- [Features](#features)
- [Architecture](#architecture)
- [Recommendation flow](#recommendation-flow)
- [Repository layout](#repository-layout)
- [Technology stack](#technology-stack)
- [Machine-learning models](#machine-learning-models)
- [Agentic engine](#agentic-engine)
- [Scoring formulas](#scoring-formulas)
- [Style and purchase intelligence](#style-and-purchase-intelligence)
- [Database](#database)
- [API](#api)
- [Run locally](#run-locally)
- [Configuration](#configuration)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)
- [Research contribution](#research-contribution)
- [Limitations](#limitations)
- [Future work](#future-work)

## Why AURA?

Many fashion recommenders optimise product discovery and suggest what a user could buy. AURA focuses first on wardrobe utility: **what can this person wear using garments they already have?** It connects five problems:

1. **Wardrobe understanding** — convert clothing photographs into garment metadata.
2. **Outfit construction** — build structurally complete combinations.
3. **Fashion compatibility** — estimate whether garment pairs work together.
4. **Context and personalisation** — use occasion, weather, preferences, feedback, and recent wear.
5. **Explainability** — return actual uploaded images, component scores, and an agent trace.

## Features

### Digital wardrobe

- Account signup, login, and profile onboarding
- Image upload with file and size validation
- CNN product-type, garment-group, and colour prediction
- Manual broad-category correction when the CNN is wrong
- Search, filtering, item details, availability, and deletion
- Local image storage for development

### Personalised recommendations

- Dress looks or top-and-bottom combinations
- Hard ownership and availability constraints
- Occasion and weather suitability
- Explicit colour, style, and fit preferences
- Learning from likes, saves, wears, skips, dislikes, and ratings
- Repetition control from recent wear history
- SHIFT15M learned compatibility
- Optional live trend retrieval with neutral fallback
- Fashion critic and one bounded revision round

### Stylist intelligence

- AI stylist grounded in the user's wardrobe and recent chat
- Persistent chat messages and separate recent context
- Cards displaying the user's actual garment images
- Local deterministic response when an LLM is unavailable
- Wardrobe composition and gap analysis
- “Should I buy this?” purchase-impact analysis
- Wear/activity history

## Architecture

### Full stack

```mermaid
flowchart TB
    User[Web / Android / iOS User]

    subgraph FE[Expo React Native Frontend]
      UI[Wardrobe · Stylist · Chat · Profile]
      State[Zustand + TanStack Query]
      Client[Axios + Secure Token Storage]
      UI --> State --> Client
    end

    subgraph BE[FastAPI Backend]
      Auth[Authentication + Profile]
      Wardrobe[Wardrobe Service]
      Rec[Recommendation Orchestrator]
      Chat[AI Stylist]
      Analyse[Style + Purchase Analysis]
    end

    subgraph AI[Models and Context]
      CNN[EfficientNetV2B0 CNN]
      Compat[SHIFT15M Compatibility]
      Weather[OpenWeather]
      Trends[Grounded Trend Retrieval]
      LLM[OpenAI / Gemini Optional]
    end

    subgraph Data[Persistence]
      DB[(SQLite)]
      Images[(Uploaded Images)]
      Artifacts[(Keras + JSON Artifacts)]
    end

    User --> UI
    Client -->|REST · JSON · multipart · JWT| BE
    Wardrobe --> CNN
    Rec --> Compat
    Rec --> Weather
    Rec --> Trends
    Chat --> LLM
    BE --> DB
    Wardrobe --> Images
    CNN --> Artifacts
    Compat --> Artifacts
```

### Recommendation pipeline

```mermaid
flowchart LR
    Q[Occasion / Prompt / Location]
    A[1. Retrieve owned wardrobe]
    B[2. Generate complete candidates]
    C[3. Add weather, profile, feedback, trends]
    D[4. Critic + hard guardrails]
    E[5. Rules + preference memory]
    F[6. SHIFT15M compatibility]
    G[7. Rank + bounded revision]
    H[8. Images + reasons + scores + trace]
    Q --> A --> B --> C --> D --> E --> F --> G --> H
```

The models have separate responsibilities:

- The **CNN** answers “What garment is this?”
- The **compatibility model** answers “How compatible is this category pairing?”
- The **agentic ranker** answers “Which valid owned outfit is best now?”
- The **LLM** explains or discusses a selected result; it cannot bypass ownership constraints.

## Recommendation flow

1. Authenticate the request.
2. Load only available wardrobe items belonging to that user.
3. Generate either `dress + optional footwear/outerwear/accessory` or `top + bottom + optional footwear/outerwear/accessory`.
4. Apply per-category caps and a maximum of 750 candidates.
5. Retrieve optional weather/trends plus preferences, feedback, learned memory, and wear history.
6. Reject incomplete, unowned, unavailable, or clearly unsuitable candidates.
7. Compute interpretable component scores.
8. Add the smaller learned SHIFT15M signal.
9. Rank and return item IDs, images, explanation, components, and execution trace.
10. Store feedback so later rankings adapt; neural weights are not retrained after every action.

## Repository layout

```text
AURA-Full-App/
├── Capstone-App/                    # Expo / React Native frontend
│   ├── src/
│   │   ├── api/                     # API client and contracts
│   │   ├── components/              # Shared UI
│   │   ├── navigation/              # Auth/onboarding/main flows
│   │   ├── screens/                 # App screens
│   │   ├── store/                   # Zustand state
│   │   └── theme/                   # Design system
│   ├── App.tsx
│   ├── package.json
│   └── .env.example
├── Capstone_Agents/                 # FastAPI backend
│   ├── agents/                      # Specialised components
│   ├── orchestrator/                # Workflow definitions
│   ├── services/                    # Domain/integration services
│   ├── model_artifacts/             # Models and metadata
│   ├── tests/                       # API/rule/agent tests
│   ├── main.py                      # ASGI entrypoint
│   ├── database.py                  # SQLite persistence
│   ├── schemas.py                   # Pydantic schemas
│   └── requirements.txt
├── model_artifacts/                 # Root CNN artifact copy
├── PROJECT_REPORT.md                # Detailed academic report
├── .gitignore
└── README.md
```

## Technology stack

| Layer | Technologies | Role |
|---|---|---|
| Frontend | Expo 57, React Native 0.86, React 19, TypeScript 6 | Cross-platform application |
| Navigation | React Navigation | Auth, onboarding, and main flows |
| Client state | Zustand | Authentication and local state |
| Server state | TanStack Query | Fetching, caching, invalidation |
| Networking | Axios | REST and multipart calls |
| Device | Expo Image, Image Picker, Secure Store | Images, selection, token storage |
| Styling | NativeWind and Reanimated | Responsive branded UI |
| API | FastAPI 0.115, Uvicorn, Pydantic | Typed HTTP backend |
| Storage | SQLite and local filesystem | Development data/images |
| Vision | TensorFlow/Keras 2.21, EfficientNetV2B0 | Garment recognition |
| Compatibility | TensorFlow/Keras, SHIFT15M-derived data | Pair scoring |
| Orchestration | LangGraph-style bounded pipeline | Inspectable agent stages |
| Context | OpenWeather, Gemini grounding | Weather and trends |
| Conversation | OpenAI or Gemini, optional | Grounded stylist responses |
| Tests | Pytest, FastAPI TestClient | Rules and API verification |

## Machine-learning models

### H&M garment classifier

The deployed multi-task EfficientNetV2B0 was trained using 105,100 usable H&M catalogue images.

| Split | Images |
|---|---:|
| Training | 84,112 |
| Validation | 10,394 |
| Testing | 10,594 |
| **Total** | **105,100** |

**Contract:** RGB `224 × 224 × 3`, float32 pixels in `0–255`.

| Output | Classes |
|---|---:|
| Product type | 131 |
| Garment group | 21 |
| Colour group | 50 |

```text
Image → augmentation → ImageNet EfficientNetV2B0
      → global average pooling → dropout
      → Dense(512, GELU) "fashion_features" → layer normalisation
      ├── product type softmax (131)
      ├── garment group softmax (21)
      └── colour group softmax (50)
```

Sparse categorical cross-entropy is `L_CE = -log p(y|x)`. The multi-task objective is:

```text
L_CNN = L_product + 0.35 L_garment + 0.35 L_colour
```

Training used flips, small rotations, zoom, contrast, AdamW, frozen-backbone training, then low-learning-rate fine-tuning with batch-normalisation frozen. The current metadata records best product-type validation accuracy **0.80065 (80.07%)**.

### SHIFT15M compatibility model

The second trained model estimates garment-category pair compatibility.

| Split | Outfits | Time |
|---|---:|---|
| Training | 40,000 | 2019-01-01 to 2019-12-19 |
| Validation | 5,000 | 2019-12-19 to 2020-02-10 |
| Testing | 5,000 | 2020-02-10 to 2020-04-06 |

The temporal split tests later distribution shift rather than randomly mixing dates.

| Test metric | Value |
|---|---:|
| Accuracy | 0.70188 |
| ROC-AUC | 0.77470 |
| Precision | 0.70297 |
| Recall | 0.69920 |
| Loss | 0.81196 |

The exported taxonomy contains numeric IQON identifiers. The backend conservatively marginalises validated broad garment families rather than claiming unsupported exact mappings. Pair probabilities become `0–100` signals aggregated across supported outfit pairs.

### Artifacts

| File | Purpose |
|---|---|
| `fashion_cnn_final.keras` | Multi-output clothing classifier |
| `fashion_cnn.metadata.json` | Input contract, vocabularies, counts, metric |
| `shift15m_compatibility_safe.keras` | Safe compatibility model |
| `shift15m_subcategory_vocab.json` | Compatibility vocabulary |
| `shift15m_compatibility.metadata.json` | Split and evaluation metadata |

## Agentic engine

| Component | Responsibility |
|---|---|
| Wardrobe retrieval | Fetch authenticated user's available items |
| Candidate generator | Construct complete candidates |
| Weather context | Retrieve temperature and conditions |
| Fashion critic | Reject invalid/unowned/contextually weak candidates |
| Compatibility scorer | Apply SHIFT15M compatibility |
| Preference memory | Learn recency-weighted attribute and pair rewards |
| Personalised ranker | Combine all signals |
| Explanation | Describe selected owned pieces |

These are **not independently trained LLM agents**. The CNN and compatibility network are trained; the agent roles are bounded software components that retrieve, validate, score, and explain. Candidate generation is capped and the critic allows at most one revision, making execution inspectable.

## Scoring formulas

All components are clamped to `0–100`; they are ranking features, not probabilities.

### Colour harmony `C`

| Palette | Score |
|---|---:|
| All neutral | 92 |
| One non-neutral family | 90 |
| Two families | 82 |
| Three families | 68 |
| More than three | 48 |

### Occasion `O`

Let `f`, `c`, `s` be formal, casual, sport counts, and `d`, `j`, `a` indicate dress, outerwear, accessory.

```text
O_formal = min(100, 55 + 12f - 7c)
O_sport  = min(100, 55 + 15s - 5f)
O_date   = min(100, 66 + 6f + 16d + 5j + 4a - 5c)
O_party  = min(100, 68 + 7f + 10d)
O_casual = min(100, 72 + 5c)
```

### Weather `W`

Start at 85. Example adjustments: hot weather with heavy layers `−30`; hot weather with shorts/T-shirt/dress/sandals `+10`; cold weather with coat/jacket/knit/boots `+12`; cold without warm clothing `−18`; rain with sandals/suede/slippers `−22`.

```text
W = clamp(W_adjusted, 0, 100)
```

### Explicit preference `P`

```text
P = clamp(70
    + 8 × preferred_colour_matches
    - 18 × avoided_colour_matches
    + 6 × preferred_style_matches
    - 15 × disliked_style_matches
    + 8 × preferred_fit_matches, 0, 100)
```

### Direct feedback `F`

Signals: save `+7`, wear `+10`, like `+8`, skip `−5`, dislike `−10`; rating adjustment is `(rating − 3) × 3`.

```text
F = clamp(50 + average_item_signal, 0, 100)
```

### Learned preference `LP`

Long-term rewards: save `+2`, like `+2.5`, wear `+4`, skip `−1.5`, dislike `−4`; rating contributes `(rating − 3) × 1.5`.

With age `d` days and 90-day half-life:

```text
recency(d) = exp(-ln(2) × d / 90)
weighted_reward = reward × recency(d)
LP = clamp(50 + 3 × attribute_signal + 2 × pair_signal, 0, 100)
```

### Novelty `N` and trends `T`

Using overlap with the last eight wears:

```text
N = max(20, 100 - 12 × overlap_count)
```

No retrieved trends gives `T = 50`; otherwise:

```text
T = min(100, 45 + 11 × matching_trend_count)
```

### Hybrid total

```text
R = 0.18C + 0.18O + 0.15W + 0.15P
  + 0.10F + 0.15LP + 0.05N + 0.04T
```

With SHIFT15M score `M`:

```text
S = round(0.88R + 0.12M)
```

Without the model, `S = round(R)`. Ownership, availability, and completeness remain hard constraints outside the formula.

## Style and purchase intelligence

The style analyser summarises category, colour, and style distribution and identifies absent or underrepresented functional groups. The purchase analyser estimates whether a proposed garment adds value:

```text
Purchase Impact = min(100, Novelty + Outfit Impact + Gap Value + Versatility)
```

- **Novelty** penalises duplicates.
- **Outfit impact** estimates newly unlocked combinations.
- **Gap value** rewards filling an identified need.
- **Versatility** rewards usefulness across items and contexts.

## Database

The development backend uses SQLite.

| Entity | Purpose |
|---|---|
| `users` | Identity, auth, profile |
| `preferences` | Colour/style/fit and profile context |
| `clothing_items` | Image, CNN metadata, correction, availability, wear count |
| `recommendations` | Outfit items, explanations, scores |
| `feedback` | Save/like/wear/skip/dislike/rating |
| `sessions` | Authentication/session state |
| `chat_messages` | Persistent conversations |
| `products`, `orders` | Supporting inherited commerce records |
| `social_posts`, `post_likes`, `follows` | Supporting inherited social records |

Wardrobe intelligence is the core capstone feature; legacy commerce/social routes are not required by the main frontend journey.

## API

Run the backend and open [Swagger UI](http://127.0.0.1:8000/docs).

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Service/model/integration health |
| POST | `/auth/signup` | Create account |
| POST | `/auth/login` | Get token |
| GET | `/auth/me` | Current user |
| PATCH | `/users/me` | Update profile |
| PUT | `/users/{user_id}/preferences` | Save preferences |
| POST | `/wardrobe/upload` | Upload and classify garment |
| GET | `/wardrobe/{user_id}` | List wardrobe |
| GET/PATCH/DELETE | `/wardrobe/{user_id}/{item_id}` | Read/correct/delete item |
| POST | `/recommend` | Generate ranked outfits |
| POST | `/feedback` | Record feedback |
| GET | `/activity/wear-logs` | Wear activity |
| GET/POST | `/chat/messages` | Read/send stylist messages |
| GET | `/wardrobe/style-analysis` | Wardrobe gaps |
| POST | `/wardrobe/purchase-impact` | Proposed purchase analysis |
| GET | `/weather` | Weather context |
| GET | `/trends/current` | Current/cached trends |
| GET | `/models/compatibility/status` | Compatibility readiness |

Protected endpoints use `Authorization: Bearer <token>`.

## Run locally

### Prerequisites

- Git
- Python **3.11 recommended**
- Node.js **20+** and npm
- Optional Expo Go for a phone

### 1. Clone

```powershell
git clone https://github.com/dmalikbe23-jpg/Capstone.git
cd Capstone
```

### 2. Backend

Terminal 1:

```powershell
cd Capstone_Agents
python -m venv .venv
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
Copy-Item .env.example .env
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

Keep it running. Verify:

- [API root](http://127.0.0.1:8000/)
- [Swagger docs](http://127.0.0.1:8000/docs)
- [Compatibility status](http://127.0.0.1:8000/models/compatibility/status)

> Start Uvicorn inside `Capstone_Agents`; root-level `main:app` fails because `main.py` is in the backend folder.

### 3. Laptop browser

Terminal 2:

```powershell
cd Capstone-App
npm install
Copy-Item .env.example .env
npx expo start --web --clear
```

Open the printed URL, commonly `http://localhost:8081`.

### 4. Phone or emulator

```powershell
cd Capstone-App
npx expo start
```

Scan using current Expo Go, press `a` for Android, or `i` for iOS on macOS. A physical phone must use the computer's LAN IP:

```dotenv
EXPO_PUBLIC_API_URL=http://192.168.1.20:8000
```

Then start the backend with LAN binding:

```powershell
python -m uvicorn main:app --host 0.0.0.0 --port 8000
```

## Configuration

### Backend `.env`

| Variable | Required? | Purpose/default |
|---|---|---|
| `OPENAI_API_KEY` | No | Optional conversational stylist |
| `OPENAI_MODEL` | No | Provider model name |
| `GEMINI_API_KEY` | No | Optional Gemini chat/trend grounding |
| `GEMINI_MODEL` | No | Gemini model name |
| `OPENWEATHER_API_KEY` | No | Live weather |
| `AURA_DATABASE_PATH` | No | `./aura.db` |
| `AURA_UPLOAD_DIR` | No | `./uploads` |
| `AURA_MODEL_PATH` | No | CNN model path |
| `AURA_METADATA_PATH` | No | CNN metadata path |
| `AURA_COMPATIBILITY_MODEL_PATH` | No | Compatibility model path |
| `AURA_COMPATIBILITY_VOCAB_PATH` | No | Compatibility vocabulary |
| `AURA_TREND_CACHE_PATH` | No | Trend cache path |
| `AURA_ALLOWED_ORIGINS` | No | Development CORS origins |
| `AURA_MAX_UPLOAD_BYTES` | No | Upload maximum; 10 MiB default |

At least one LLM key is needed for provider-generated chat. The local wardrobe, CNN, recommendation engine, analysis, and deterministic chat fallback work without one.

### Frontend `.env`

```dotenv
# Web/iOS simulator
EXPO_PUBLIC_API_URL=http://127.0.0.1:8000

# Android emulator: http://10.0.2.2:8000
# Physical phone: http://<COMPUTER_LAN_IP>:8000
```

Restart Expo with `--clear` after changing it.

> [!CAUTION]
> Never commit `.env`, databases, uploads, or credentials. Revoke any API key exposed in GitHub, screenshots, source files, issues, or chats.

## Testing

### Backend

```powershell
cd Capstone_Agents
.\.venv\Scripts\Activate.ps1
python -m pytest -q
```

Tests cover API flows, wardrobe rules, mapping, agent guardrails, scoring, and compatibility inference.

### Frontend

```powershell
cd Capstone-App
npx expo install --check
npx tsc --noEmit
```

### Manual smoke test

- `/health` succeeds and reports model readiness.
- Signup/login returns an authenticated user/token.
- Upload creates a garment and image URL.
- Category correction affects candidate construction.
- A complete wardrobe produces owned-item recommendations.
- Feedback changes future score components.
- Core recommendations still work without optional provider keys.

## Troubleshooting

### `Could not import module "main"`

Run from the backend folder:

```powershell
cd D:\AURA-Full-App\Capstone_Agents
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

### `WinError 10013` / port error

```powershell
Get-NetTCPConnection -LocalPort 8000 -ErrorAction SilentlyContinue |
  Select-Object LocalAddress, LocalPort, State, OwningProcess
```

Stop only the confirmed process with `Stop-Process -Id <PID>`, or use port 8001 and update the frontend URL.

### Browser refuses connection

The backend is stopped, crashed, or on another port. Check its terminal and `/health` first.

### Login fails

- Confirm backend and frontend ports match.
- Restart Expo with `--clear` after `.env` changes.
- Signup first; local users are not created automatically.
- Inspect the browser network response and FastAPI terminal.

### Phone cannot connect

- Use the computer LAN IP, not `127.0.0.1`.
- Bind backend to `0.0.0.0`.
- Use the same network and allow Python through private-network firewall.

### Expo Go is incompatible

Update Expo Go. If it cannot support this SDK, use web or a compatible development build; do not randomly downgrade packages.

### Upload analyses forever

Check backend TensorFlow/image errors, model paths, supported JPEG/PNG type, upload size, and `/health` model status.

### Wardrobe is incomplete

Upload one dress, or at least one corrected top and one corrected bottom. Correct trousers accidentally classified as a top.

### AI/trends use fallback

The provider key, quota, model, or network may be unavailable. Check `.env`, `/health`, and backend logs, then restart. Core recommendations do not require an LLM.

## Research contribution

AURA's novelty is its integrated, inspectable approach rather than a claim of one new neural architecture:

1. Recommendations use real owned wardrobe images.
2. Garment recognition and outfit compatibility are separated.
3. Compatibility uses temporal distribution-shift evaluation.
4. Hard ownership/completeness constraints sit outside learned and generative scoring.
5. The hybrid ranking formula is reproducible.
6. Personalisation combines explicit preferences and recency-decayed behaviour.
7. Trend retrieval is bounded and low-weight.
8. Wardrobe gaps and purchase impact support intentional consumption.
9. Agent execution is traceable and revision-bounded.

See [`PROJECT_REPORT.md`](PROJECT_REPORT.md) for the academic-style report.

Recommended future evaluation includes Precision@K/NDCG, coverage, diversity, repetition, weather/occasion violation rates, ablation studies, expert ratings, paired preferences, and inter-rater agreement.

## Limitations

- H&M and a 2019–2020 SHIFT15M subset cannot represent all cultures, climates, bodies, brands, or current trends.
- Catalogue-to-wardrobe domain shift reduces CNN reliability.
- Broad category marginalisation limits compatibility precision.
- Hand-designed weights require validation in a larger user study.
- Fashion quality is subjective and contextual.
- Provider integrations depend on availability and quota.
- Body/sizing and skin-tone fields are user context, not CV measurements.
- SQLite/local storage are for local research, not multi-server deployment.
- No photorealistic virtual try-on, exact fit, or drape simulation is provided.
- OAuth, verified email, cloud storage, monitoring, and production secret management remain future work.

AURA should support self-expression rather than enforce one beauty standard. Production requires HTTPS, restrictive CORS, object storage, managed secrets, retention/deletion controls, encryption, rate limiting, monitoring, and privacy review.

## Future work

- Visual compatibility from garment embeddings or outfit sets
- FashionCLIP/set-transformer baselines and ablations
- Expert pairwise judgements and structured negative feedback
- Pairwise/listwise learning-to-rank for score weights
- Score calibration and uncertainty
- Counterfactual “replace one item” explanations
- Time, geography, season, and trend-drift monitoring
- Fairness studies across body types, skin tones, gender expression, and cultural dress
- Privacy-preserving/federated personalisation
- PostgreSQL, object storage, OAuth, observability, and CI/CD

## Project provenance

AURA combines and substantially extends structures originally explored in:

- [akarsh-dhingra/Capstone-App](https://github.com/akarsh-dhingra/Capstone-App)
- [sana1H/Capstone_Agents](https://github.com/sana1H/Capstone_Agents)

The integrated wardrobe backend, trained models, compatibility service, agentic ranking, personalisation, fallbacks, evaluation, and frontend/backend connection form the AURA capstone. Review included upstream licenses and repositories before redistribution or commercial use.

---

<p align="center"><strong>AURA helps users wear more of what they already own.</strong></p>

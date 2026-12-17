# AgriGuard AI — Smart Insect Identification, Crop Protection & AI Farming Assistant

BS Artificial Intelligence Semester Project built with **Next.js (App Router, TypeScript, Tailwind CSS, Recharts)**, **FastAPI**, **PyTorch (ResNet50)**, **MongoDB**, and **Open-Meteo**.

## Project Structure

```text
webproject/
├── .env.example                    # Environment variable template
├── README.md                       # Setup & academic notes
├── backend/
│   ├── requirements.txt            # Python dependencies
│   ├── models/                     # Trained PyTorch checkpoint directory
│   ├── uploads/                    # Uploaded scan and crop journal images
│   ├── tests/test_api.py           # Automated backend API & pipeline tests
│   └── app/
│       ├── main.py                 # FastAPI app, startup lifespan, CORS, /api/health
│       ├── config.py               # Environment settings
│       ├── database.py             # MongoDB connection & indexes
│       ├── schemas.py              # Pydantic request/response schemas
│       ├── auth.py                 # bcrypt hashing, JWT auth, Farmer/Admin RBAC
│       ├── ml_model.py             # ResNet50 model loader & inference engine
│       ├── knowledge_seed.py       # Verified FAO/CABI pest knowledge records
│       ├── routes_scanner.py       # Scanner prediction, model info, scan history
│       ├── routes_pests_assistant.py # Searchable pest library & RAG assistant
│       └── routes_journal_weather_admin.py # Crop journal, Open-Meteo weather, Admin analytics
└── frontend/
    ├── package.json
    ├── next.config.ts
    └── src/
        ├── lib/                    # API client & TypeScript types
        ├── context/AuthContext.tsx # Client authentication state
        ├── components/             # Reusable UI components (Navbar, Sidebar, StatCard, etc.)
        └── app/                    # Next.js App Router pages (SSG, ISR, SSR, CSR)
```

## Setup & Run Instructions

### 1. MongoDB & Environment Variables
1. Ensure MongoDB is running locally (`mongodb://localhost:27017`) or provide a MongoDB Atlas URI.
2. Copy `.env.example` to `backend/.env` and `frontend/.env.local` (setting `NEXT_PUBLIC_API_URL=http://localhost:8000`).
3. Optional: to seed an initial Admin user on startup, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env`.

### 2. Model Checkpoint Placement
Place the 102-class IP102 ResNet-50 checkpoint (`resnet50_ip102_finetuned.pth`, output size `102` IP102 pest classes) in `backend/models/` and set `MODEL_PATH=models/resnet50_ip102_finetuned.pth` in `backend/.env`.

### 3. Backend (FastAPI + PyTorch)
```powershell
cd backend
uv venv --python 3.12 .venv
uv pip install --python .venv/Scripts/python.exe "torch==2.5.1" "torchvision==0.20.1" --index-url https://download.pytorch.org/whl/cpu
uv pip install --python .venv/Scripts/python.exe -r requirements.txt
.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

### 4. Frontend (Next.js)
```powershell
cd frontend
npm install
npm run build
npm run start
```
(Or `npm run dev` for development at `http://localhost:3000`.)

### 5. Running Backend Tests
```powershell
cd backend
.venv\Scripts\python.exe -m unittest tests/test_api.py -v
```

## Rendering Strategies Demonstrated (Next.js App Router)
- **SSG (`force-static`)**: `/` Public landing page
- **ISR (`revalidate = 3600`)**: `/model-docs` Model architecture & preprocessing documentation
- **SSR (`force-dynamic`)**: `/dashboard` and `/admin`
- **CSR (`"use client"`)**: `/login`, `/register`, `/pests`, `/pests/[id]`, `/dashboard/scanner`, `/dashboard/assistant`, `/dashboard/weather`, `/dashboard/history`, `/dashboard/profile`

## Authentication & Security
- OAuth2 Password Flow via `POST /token` (`OAuth2PasswordRequestForm`) and `POST /api/auth/login`
- Short-lived signed JWT tokens (`ACCESS_TOKEN_EXPIRE_MINUTES=30`), `bcrypt` password hashing, and Role-Based Access Control (`farmer`, `admin`)

## Group Members
- Add group member names & roll numbers here before final submission.
- Add final model metrics screenshots here before final submission.

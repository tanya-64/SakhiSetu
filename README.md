# SakhiSetu — Voice-First SHG Fair Allocation, Pricing & Transparent Payout Platform

SakhiSetu is a voice-first agentic production, fair work allocation, and transparent piece-rate payout platform for Women's Self-Help Groups (SHGs), built strictly from **SakhiSetu v2.0** documentation.

## Core Guarantees
- **Deterministic Financial & Trust Engine (`backend/engine.py`)**: Zero LLM math.
- **Costing & Pricing Advisor (§4.2)**: Flags underpriced buyer offers below the group's labour floor (`₹60/pc` default) before order acceptance.
- **Fairness Floor + Contextual Trust Allocator (§5.5)**: $\varphi = 0.50$ equal floor + trust-weighted split with iterative water-filling and largest-remainder rounding, plus a floor-breach guardrail.
- **Quality-Tier Governance (§5.6)**: Rotating checker roster (no self-grading), written tier definitions, second confirmation on Tier C / Rejected downgrades, and per-checker bias audit logs.
- **Dispute–Trust Firewall (§5.7)**: Filing or losing a dispute never affects trust scores; leader-involved disputes escalate to Federation Staff.
- **Voice PIN Privacy (§4.9, §8)**: Individual earnings are gated behind a 4-digit Voice PIN (demo PIN: `1234`) for shared-phone safety, with Web Speech API read-backs and member-by-member confirmation.
- **LokOS Reconciliation Export (§2, §11)**: Exports payout ledgers as CSV/JSON for federation bookkeeping.

## Local Development

### 1. Backend
```bash
pip install -r requirements.txt
uvicorn backend.main:app --reload --port 8000
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

### 3. Tests
```bash
pytest backend/test_engine.py -v
```

## Single-Service Deployment (Render)
1. Push repository to GitHub.
2. Connect to Render using `render.yaml` (`bash build.sh` builds both Python deps and `frontend/dist`, and `uvicorn backend.main:app --host 0.0.0.0 --port $PORT` serves both `/api/*` and the React SPA).
3. Optionally set `GEMINI_API_KEY` and `FIREBASE_CREDENTIALS_JSON` in Render Environment Variables.

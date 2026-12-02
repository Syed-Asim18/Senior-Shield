# SeniorShield — hybrid scam detection + Link Scanner

The existing SeniorShield React/Vite site, extended with

* the **already-trained** SMS spam classifier (from the separate `sms-spam-classifier` project, **not retrained, not replaced**),
* a **FastAPI** backend that serves it and a **Link Scanner**,
* a **hybrid decision engine** that combines the Indian rule engine, the ML prediction and per-link verdicts.

> SeniorShield is an educational project. It can miss scams and can wrongly worry about genuine messages.
> It never guarantees protection. When in doubt, call your bank on the number printed on your card, or dial **1930**.

## Layout

| Path | What it is |
|---|---|
| `frontend/` | The original site + new Link Scanner page, hybrid panels, Hindi/English text, extra Indian rules |
| `backend/` | FastAPI app (`app/`), tests (`tests/`), `requirements.txt` |
| `ml/sms-spam-classifier/` | The preserved ML project and trained model (`models/spam_classifier.joblib`); `ml/PROVENANCE.sha256` |
| `backups/` | Byte-exact copy of the original site ZIP (`BACKUP.sha256`) taken **before** any change |
| `shared/fixtures/messages.json` | 34-message test corpus (scams, genuine, Hindi, link cases) |
| `.env.example` | Every backend setting |
| `ARCHITECTURE.md`, `ML_DOCUMENTATION.md`, `LINK_SCANNER_DOCUMENTATION.md`, `INTEGRATION_PLAN.md`, `TEST_REPORT.md` | Documentation |

## Run it (development)

```bash
# 1. backend  (Python 3.11+; scikit-learn must be 1.9.1 to match the model)
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp ../.env.example .env        # optional; everything has a default
uvicorn app.main:app --port 8000

# 2. frontend (Node 18+) in another terminal
cd frontend
npm install
npm run dev                    # http://localhost:5173 ; /api is proxied to http://127.0.0.1:8000
```

Tests: `cd backend && pytest` · `cd frontend && npm test` · browser suite: build + `npx vite preview --port 4173`, start the backend, then `python tests/e2e/e2e.py` (needs `pip install playwright`).

Separate deployment: set `VITE_API_BASE=https://api.example.org` at build time and add the site origin to `ALLOWED_ORIGINS`.

## What works without what

| If this is missing… | …this still works |
|---|---|
| Python backend | The full original site and the in-browser rule engine. The Message Checker shows rule results only and says the ML check was unavailable. The Link Scanner runs a limited **local-only** check in the browser and can only answer *Suspicious* or *Unknown*. |
| ML model file / incompatible version | Rules + Link Scanner. The response says `ml.status = "unavailable"` with a reason; no score is invented. |
| Threat-intelligence API keys | Local URL analysis (15 checks, brand impersonation). Verdicts cannot be *No known threat detected* unless the domain is an official one; otherwise *Unknown – unable to verify*. |
| Network access from the backend | Same as above; redirects/TLS checks are reported as "could not be completed". |

## Privacy in one paragraph
Message text is analysed in the browser and sent to **your own** SeniorShield backend for the ML check and URL extraction. It is not stored and, by default, not logged. Only **sanitised URLs** (no username/password, no fragment) are ever sent to a third-party reputation service, and only when a key is configured and the user leaves that option on. Message text is never sent to a third party. No API key is ever present in frontend code.

# Architecture

```
Browser (React/Vite)                                   Python backend (FastAPI)
┌──────────────────────────────┐   POST /api/analyze/combined   ┌──────────────────────────────┐
│ Rule engine (JS, unchanged)  │ ─────────────────────────────▶ │ extract URLs                 │
│  + 10 additive Indian rules  │                                │ ML: spamclf (loaded once)    │
│ hybridEngine.combine()       │ ◀───────────────────────────── │ Link analysis per URL        │
│ i18n EN/HI · Senior Mode     │   { ml, urls[] }               │ Threat intel (optional keys) │
└──────────────────────────────┘                                └──────────────────────────────┘
```

## Why the rule engine stays in the browser
The original engine is JavaScript and is the product's core. Re-implementing it in Python would create two engines that drift apart, and would remove the guarantee that the site works with no backend. So the backend serves **ML + links**, and the browser merges the three evidence streams. Individual rule, ML and link results stay inspectable in the UI ("How we checked this").

## Hybrid decision policy (`frontend/src/utils/hybridEngine.js`)
Not an average.
1. **Rule score is a floor.** Nothing lowers it; a low ML probability or a clean link cannot cancel a UPI/OTP/digital-arrest warning (reported as a contradiction).
2. **ML spam alone** lifts to 25–35 ("Be careful") and is labelled *generic spam*, not fraud.
3. **Agreement**: rules ≥ 21 and ML spam → +6 (+10 if ≥ 0.9).
4. **Links**: only the worst link counts. malicious +40, floor 81; suspicious +25, floor 41; unknown +5 only if already flagged; clear +0. Points already counted by the rule engine's own `suspicious-url` indicator are consolidated (only the difference is added).
5. **Unknown/failed checks** never downgrade and never produce "safe".
6. **Contradictions** are listed (`ml_ham_rules_strong`, `ml_ham_link_bad`, `link_clear_message_flagged`).
7. Every adjustment is recorded with a code and explained in the user's language. Scores are integers, 0–100.

Labels shown: **ML spam prediction**, **Rule-based scam indicators**, **Combined risk assessment**.

## API design
| Method & path | Purpose |
|---|---|
| `GET /api/health` | status, model info (artifact hash, versions, *reported* training metrics with a note), which intel sources are configured |
| `POST /api/analyze/message` | ML prediction only |
| `POST /api/analyze/link` | Link Scanner (text or URL) |
| `POST /api/analyze/combined` | ML + all links in the message |

Pydantic validates input; errors are `{error:{code,message,fields}}` and never echo the submitted text. Limits: body 64 KB, message 5,000 chars, URL 2,048 chars, 10 URLs, 3 concurrent URL analyses, per-IP rate limit (default 30/min → 429 + `Retry-After`). CORS allow-list from `ALLOWED_ORIGINS`. Responses carry `no-store`, `nosniff`, `X-Frame-Options`, `Referrer-Policy`.

## Data flow (Message Checker)
1. User submits text → rule engine runs immediately in the browser (result shown at once).
2. Frontend calls `/api/analyze/combined` (15 s timeout, no credentials, no keys).
3. Backend: ML prediction; URL extraction; per-URL analysis (local → redirects/TLS → intel).
4. `combine()` merges results; panels show the summary, the engine breakdown and the explanation.
5. Any failure → `combine()` returns the rule result and a visible "check unavailable" note.

## Security
* No OTP/UPI-PIN/CVV/password is ever requested; no message is stored; backend logs metadata only (route, status, duration, counts).
* All dynamic text is rendered through React (no `dangerouslySetInnerHTML`); URLs are shown as text, never auto-opened or made clickable.
* SSRF and sandboxing rules: see `LINK_SCANNER_DOCUMENTATION.md`.
* API keys live only in backend environment variables.
* Frontend API client never throws and validates response shapes before use.
* Known gaps: the rate limiter is in-memory per process (use a gateway for multi-instance deployments); no authentication (the API is meant for the site's own users); no TLS termination included.

# Test report — what was actually executed

Run on 2026-11-25 in the build sandbox (Python 3.13, Node, Chromium via Playwright).

| Suite | Command | Result |
|---|---|---|
| Backend (ML load/missing/corrupt/version/strict/load-once, SSRF, redirects, link categories, threat-intel adapters, API validation, rate limit, CORS, headers, no content logging) | `cd backend && pytest` | **164 passed** |
| Preserved ML project's own tests | `cd ml/sms-spam-classifier && pytest` | **9 passed** |
| Frontend unit/integration | `cd frontend && npm test` (vitest) | **98 passed** in 4 files: `rules` (59: golden non-regression, 34-message corpus, new-rule and false-positive checks, Hindi), `hybrid` (29: policy P1–P7, fallbacks), `api` (6: failure mapping, shape validation, no credentials/keys), `i18n.hybrid` (4: EN/HI key parity, placeholders, every new rule has Hindi) |
| Browser E2E (Chromium) | `python frontend/tests/e2e/e2e.py` against `vite preview` + live uvicorn | **100 checks passed, 0 console/page errors** |

## Browser checks covered
All 10 routes render (incl. 404); navbar contains Check a Link and navigates; Message Checker with live backend shows all three required labels and the explanation; backend-down fallback (rule result kept, no fake ML number); Link Scanner empty-input error, suspicious look-alike on `.xyz`, official domain not flagged, "threat intel not configured" shown, offline fallback never says "No known threat" or "Malicious"; no horizontal overflow on Home, Message Checker (with result) and Link Scanner (with result) at **320, 360, 390, 430, 768, 1280 px × English/Hindi × Senior Mode on/off** (72 combinations); Hindi pages contain only brand names in Latin script. Screenshots: `frontend/tests/e2e/shots/`.

## Problems found by these tests and fixed
Hindi "safe account" demand was under-scored (added a Hindi-only rule + combo); API client ignored a `timeoutMs` option (added); Home showed 3+1 cards (layout fixed: 4/2×2/1 column); several earlier link false positives (listed in the code comments/tests).

## NOT done / limits of this testing
* **No real threat-intelligence call was made** (no API keys exist). Adapters were tested with mocked HTTP only; real response formats should be re-checked with a key.
* **No real website was visited.** The sandbox network is allow-listed; redirect/TLS/SSRF logic was tested with mock transports and resolvers. The browser run used `LINK_NETWORK_CHECKS=false`.
* Only Chromium, headless, desktop-emulated widths; no real phones, Safari, Firefox, or screen readers.
* Hindi text was written by the assistant and has **not** been reviewed by a native speaker.
* The ML model was not re-evaluated. The figures 99.0 % accuracy / 97.6 % precision / 94.7 % recall / 96.1 % F1 (3 FP, 7 FN) are the **original held-out results**, not integration results; they say nothing about Indian scams.
* The rule-engine "expected" labels for the 34-message corpus were written by the assistant, not independently labelled; this is a small regression corpus, not an accuracy benchmark.
* No load or penetration testing.

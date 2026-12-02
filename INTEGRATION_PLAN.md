# Integration plan (as executed)

**Backup first:** `backups/seniorshield-module7-original.zip` (SHA-256 in `BACKUP.sha256`) was taken from the uploaded ZIP before any edit.

## Preserved unchanged
Original rule engine (`messageAnalyzer.js`, `scamPatterns.js`), pages (Home, Emergency, Complaint Toolkit, Safety Cards, Learn, Simulator, Help), Senior Mode, language switcher, risk levels. A golden snapshot of the original engine's output (`frontend/tests/golden`) proves no original indicator was lost.

## Modified (additively)
`App.jsx` (route), `navigation.js` (nav item), `actionCards.js` (card), `MessageVerifierPage.jsx`, `RiskResult.jsx`, `i18n/index.js` + `i18n/hi/index.js` (merge new text), `scamPatterns` consumers (extra rules merged), `index.css` (import), `vite.config.js` (dev proxy + vitest), `package.json` (`test` script, vitest). The old privacy sentence "not sent to an external AI service" was replaced because it would no longer be true.

## New
`backend/`, `ml/` (copy of the existing ML project), `frontend/src/{services/api.js, utils/hybridEngine.js, utils/linkFallback.js, data/scamPatternsExtra.js, data/scamCategories.js, data/hybridText.js, data/i18n/hi/hybrid.js, components/{LinkReport,HybridPanels,ScannerTabs}.jsx, pages/LinkScannerPage.jsx, styles/hybrid.css}`, tests, docs.

## Dependencies
Backend: fastapi, uvicorn, httpx, pydantic, scikit-learn **1.9.1** (must match the model), joblib, pandas, numpy. Frontend: vitest (dev only).

## Compatibility risks
* scikit-learn version drift → model may fail to load (reported, optional strict mode).
* New rules raised the score of 13 of the 45 golden messages (additive by design).
* A deployed backend must allow the site origin in `ALLOWED_ORIGINS` or be reverse-proxied under `/api`.
* The in-memory rate limiter is per-process.

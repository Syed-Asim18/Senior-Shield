# SeniorShield

Cyber Safety Made Simple: a simple, accessible, bilingual (English / हिंदी) cybersecurity-awareness website for
senior citizens in India. It is an educational community project, not a government website.

**Learn → Practice → Check → Act**

| Page | Route | What it does |
|---|---|---|
| Home | `/` | Entry points, the four-step journey, 1930 helpline, quick safety reminders |
| Emergency Help | `/emergency` | Calm, step-by-step guidance for 10 situations, evidence checklist, official help |
| Check a Message | `/check-message` | Local rule-based risk check (English and Hindi), score 0–100, nothing leaves the browser |
| Learn | `/learn` | 12 short lessons with search, filters and a quick check each |
| Scam Simulator | `/simulator` | 14 practice scenarios (12 scams, 2 genuine messages) |
| Help & Helplines | `/help` | "What do I do now?", official resources, trusted sources |

Everything runs in the browser. There is no backend, database, account, analytics or AI service.
The browser only remembers two settings (Senior Mode and language) in `localStorage`.

## Run
    npm install
    npm run dev       # http://localhost:5173
    npm run build     # production build in dist/

## Project layout
- `src/pages/`, `src/components/` – screens and reusable parts
- `src/context/` – Senior Mode and language (small React contexts, no extra libraries)
- `src/data/` – all English content (lessons, scenarios, guidance, patterns)
- `src/data/i18n/` – translations: `en.js` (interface text), `index.js` (builds each language), `hi/` (Hindi)
- `src/utils/` – the message analyzer and link inspector (links are never opened)
- `src/styles/` – design tokens first, then base, layout, components and one file per feature

## Complaint Toolkit and Scam Safety Cards (Module 7)

- `/report` is the **Cybercrime Complaint Toolkit**: eight incident categories, each with its own checklist (incident information, documents, evidence, immediate actions), progress bar, reset, copy as plain text, print, "if you have already acted" steps and official links. `/report?type=upi` opens a category directly.
- `/safety-cards` holds twelve **Scam Safety Cards** with the same seven parts each (what it looks like, warning signs, DO, DON'T with the reason, if you have already acted, evidence to preserve, where to get help). `/safety-cards?card=whatsapp` opens a card directly.
- Content lives in `src/data/toolkitData.js` (checklist items by id, plus the categories) and `src/data/safetyCards.js`. Screen text is in `src/data/toolkitText.js`. Hindi is in `src/data/i18n/hi/` (`toolkit.js`, `safetyCards.js`, `toolkitUi.js`).
- Tick marks are kept in memory only. Nothing is saved or sent anywhere, and the pages never ask for an OTP, PIN, card number, password or ID.
- Official links are in `src/data/officialResources.js` (`OFFICIAL_LINKS`). Two NPCI pages named in the brief could not be opened while building and are listed under `UNVERIFIED_LINKS` instead of being shown. Check them and move them into `OFFICIAL_LINKS`.
- The tag on each checklist item ("usually asked on the official form", "helps explain", "do this now", "only if it applies") is a guide. The portal's current form always takes precedence. Re-check the labels against the live portal before each release.

## Adding a language (for example Kannada)
1. Copy `src/data/i18n/hi/` to `kn/` and translate the same keys (anything left out falls back to English).
2. Add the language to `LANGUAGES` and `OVERRIDES` in `src/data/i18n/index.js`.
3. Add Kannada font support in `index.html`, and, if the Message Checker should read Kannada messages,
   add patterns like those in `src/data/scamPatternsHi.js`.

## Official information (re-check before each release)
- Helpline `1930` and the portal `https://cybercrime.gov.in` (`src/data/helpline.js`)
- RBI fraud-awareness page and the NPCI UPI Safety Shield page (`src/data/officialResources.js`)

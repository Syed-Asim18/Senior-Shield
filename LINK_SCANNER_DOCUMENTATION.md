# Link Scanner documentation

The Link Scanner answers one question: *"Is there evidence that this link is dangerous?"* It works on its own (paste a link) or as part of the Message Checker (every link in the message is analysed separately). **It never opens a link for the user and never executes anything from a site.**

## Verdicts
| Verdict | Meaning | When it is given |
|---|---|---|
| **Malicious** | A threat-intelligence source lists the URL | Only from a completed threat-intel "listed" answer (Safe Browsing match, or ≥ 2 VirusTotal engines). Local heuristics **never** produce Malicious. |
| **Suspicious** | Warning signs found | Any *high* local finding, or ≥ 30 local points; or one VirusTotal engine ("weak signal"). A single weak sign is not enough. |
| **No known threat detected** | Checked and nothing found | Only when a configured intel source completed with "clear", or the domain is an official one for a known brand. This is **not** "safe". |
| **Unknown – unable to verify** | Not enough evidence either way | Default. Not found in a blacklist ≠ safe; HTTPS ≠ legitimate. |

For shortened links the verdict of the *destination* is used, and the chain is shown.

## The 15 local checks (no network)
1. IP-address host (including decimal/hex/octal spellings), internal addresses  
2. Username/password or `@` trick in the address  
3. URL shortener  
4. Unusual port  
5. No HTTPS (HTTPS itself is *never* counted as a good sign)  
6. Look-alike / mixed-script characters, punycode (`xn--`)  
7. Indian and global brand impersonation (≈ 35 brands: banks, UPI apps, telcos, Flipkart/Amazon, RBI, UIDAI, Income Tax, IRCTC, India Post, EPFO, DigiLocker, gov.in/nic.in, WhatsApp, Telegram…): brand in sub-domain, in path, hyphenated look-alike, one-letter typo, or a government/scholarship claim on a non-government domain  
8. Risky top-level domains, and lure words on them  
9. Too many sub-domains or hyphens  
10. Free shared hosting (github.io, vercel.app, blogspot…)  
11. Random-looking domain name  
12. Very long URL / heavy percent-encoding  
13. Redirect, sensitive-data or opaque parameters in the query string  
14. Dangerous file type (`.apk`, `.exe`, `.zip`, …), also detected from the response headers  
15. Scam wording (free recharge, KYC, prize, refund, …) around a brand/domain mismatch  

Official-domain matching prevents false alarms: `hdfcbank.com`, `sbi.co.in`, `mygov.in`, `jio.com` and similar are tested explicitly.

## Network checks (when `LINK_NETWORK_CHECKS=true`)
* **Redirect chain** – one header-only `GET` per hop; the body is never read; no JavaScript, cookies or credentials; max 5 redirects; hard wall-clock deadline.
* **TLS** – handshake only; reports certificate validity, issuer, age.
* **SSRF protection** – http/https only; ports 80/443 only; no credentials in URLs; *every* DNS answer must be a public address (loopback, private, link-local, CGNAT, multicast, IPv6 transition ranges, cloud-metadata addresses are refused); the connection is **pinned to the validated IP** (Host/SNI keep the real name, so certificates are still verified); **every redirect hop is re-validated**; HTTP proxies from the environment are ignored.
* If a check cannot finish the report says so ("could not be completed") and the verdict falls back to Unknown. Nothing is invented.

## Threat intelligence – **optional, off until you add keys**
No free access is assumed. With no key, that source shows *Not configured* and local analysis still works.

| Source | Setting | What the code does |
|---|---|---|
| Google Safe Browsing (Lookup API v4) | `GOOGLE_SAFE_BROWSING_API_KEY` | URL lookup; match → *listed*, no match → *clear* |
| VirusTotal API v3 | `VIRUSTOTAL_API_KEY` | **Lookup only**, never uploads/submits. Local budget 4 requests/min and 500/day (public-key limits); ≥ 2 malicious engines = listed, 1 = weak signal |
| PhishTank | `PHISHTANK_ENABLED=true`, `PHISHTANK_APP_KEY` | Optional |

Source statuses: `listed`, `weak_signal`, `clear`, `not_found`, `not_configured`, `rate_limited`, `unavailable`, `error`. Results are cached briefly (TTL) to save quota.

**Terms, quotas and pricing change and differ between free and commercial use. Read each provider's current terms before deploying** (for example, free/public tiers are generally limited to non-commercial use and low volume). The limits above are the *local safety budgets* in this code, not a statement of what the providers currently allow.

**Privacy:** only the sanitised URL (credentials and `#fragment` removed) is sent to a provider; message text is never sent. Keys exist only in the backend environment.

## API
`POST /api/analyze/link` `{ "input": "text or URL", "use_threat_intel": true, "resolve_redirects": true }`  
Errors: 422 `invalid_url` / `no_url_found`; 413 too large; 429 rate limited. Each URL report contains `verdict`, `verdict_reason`, `risk_score`, `domain`, `brand`, `findings[]` (code, severity, points), `redirects`, `destination`, `tls`, `threat_intel` (per-source status), `checks_incomplete`, `recommended_action`.

## Limitations
* A brand-new phishing site that no list knows yet will show *Unknown* or *Suspicious*, not *Malicious*.
* A compromised legitimate site can look clean.
* Brand/keyword lists are finite (≈ 35 brands) and English/Hinglish-centric.
* Sites that behave differently for security scanners, or that only redirect via JavaScript, are not followed (JavaScript is never executed).
* No real third-party service was contacted during development: threat-intel adapters were tested with **mocked** responses only.

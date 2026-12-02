"""Browser E2E for SeniorShield (Playwright, Chromium). Needs: uvicorn on :8000 and `vite preview` on :4173."""
import json, sys
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:4173"
SHOTS = __file__.rsplit("/", 1)[0] + "/shots"
UPI = "I have sent you Rs 5000 by mistake on PhonePe. Please approve the collect request and enter your UPI PIN to receive the money back."
BAD_LINK = "Claim cashback at http://paytm-cashback-win.xyz today"
results, errors = [], []

def rec(name, ok, detail=""):
    results.append({"test": name, "ok": bool(ok), "detail": detail})
    print(("PASS " if ok else "FAIL ") + name + (f"  -> {detail}" if detail and not ok else ""))

def overflow(page):
    return page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")

def setup(page, lang="en", senior=False):
    page.goto(BASE + "/")
    page.evaluate("([l,s]) => { try { localStorage.clear() } catch(e){} }", [lang, senior])
    page.reload()
    if lang == "hi": page.locator("button.lang-switch__btn[lang=hi]").click()
    if senior and page.locator("button.senior-bar__switch").get_attribute("aria-checked") != "true":
        page.locator("button.senior-bar__switch").click()

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 900})
    page = ctx.new_page()
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    page.on("console", lambda m: errors.append(f"console.error: {m.text}") if m.type == "error" and "Failed to load resource" not in m.text else None)

    # 1. every route renders and has content
    routes = ["/", "/emergency", "/check-message", "/link-scanner", "/learn", "/simulator", "/report", "/safety-cards", "/help", "/does-not-exist"]
    for r in routes:
        page.goto(BASE + r)
        page.wait_for_selector("main, #root >> *", timeout=5000)
        txt = page.inner_text("body")
        rec(f"route {r} renders", len(txt) > 80, f"{len(txt)} chars")
    # 2. navigation
    page.goto(BASE + "/")
    nav = page.locator("nav a")
    labels = [nav.nth(i).inner_text().strip() for i in range(nav.count())]
    rec("navbar has Link Scanner item", any("link" in l.lower() for l in labels), str(labels))
    page.locator("nav a", has_text="Link").first.click()
    rec("nav click goes to /link-scanner", page.url.endswith("/link-scanner"), page.url)

    # 3. message verifier with backend: hybrid panels
    page.goto(BASE + "/check-message")
    page.locator("textarea").first.fill(UPI)
    page.locator("button.btn--primary").first.click()
    page.wait_for_selector("details.engine-details > summary", timeout=20000)
    page.locator("details.engine-details > summary").click()
    page.wait_for_selector("text=ML spam prediction", state="visible", timeout=5000)
    body = page.inner_text("body")
    for label in ["ML spam prediction", "Rule-based scam indicators", "Combined risk assessment"]:
        rec(f"message page shows '{label}'", label in body)
    rec("message page shows explanation of combination", "rule" in body.lower() and ("floor" in body.lower() or "agree" in body.lower() or "combined" in body.lower()))
    rec("no horizontal overflow on result (1280)", overflow(page) <= 0, str(overflow(page)))
    page.screenshot(path=f"{SHOTS}/message-hybrid-1280.png", full_page=True)

    # 4. message verifier with backend DOWN: rules still work
    ctx2 = b.new_context(viewport={"width": 1280, "height": 900})
    pg2 = ctx2.new_page()
    pg2.route("**/api/**", lambda route: route.abort())
    pg2.goto(BASE + "/check-message")
    pg2.locator("textarea").first.fill(UPI)
    pg2.locator("button.btn--primary").first.click()
    pg2.wait_for_timeout(2500)
    t2 = pg2.inner_text("body")
    rec("backend down: rule result still shown", "Rule-based scam indicators" in t2 or "UPI" in t2 or "risk" in t2.lower())
    rec("backend down: no fake ML probability", "ML spam prediction" not in t2 or "unavailable" in t2.lower() or "could not" in t2.lower() or "not available" in t2.lower(), t2[:0])
    pg2.screenshot(path=f"{SHOTS}/message-backend-down.png", full_page=True)
    # 5. link scanner backend down
    pg2.goto(BASE + "/link-scanner")
    pg2.locator("textarea").first.fill(BAD_LINK)
    pg2.locator("button.btn--primary").first.click()
    pg2.wait_for_timeout(2500)
    t3 = pg2.inner_text("body")
    rec("link scanner offline fallback shows a result", any(w in t3 for w in ["Suspicious", "Unknown", "Unable to verify", "unable to verify"]), t3[-300:])
    rec("link scanner offline never says Safe/Malicious", "No known threat detected" not in t3 and "Malicious" not in t3.split("Limitations")[0][-400:])
    pg2.screenshot(path=f"{SHOTS}/link-backend-down.png", full_page=True)
    ctx2.close()

    # 6. link scanner with backend
    page.goto(BASE + "/link-scanner")
    page.locator("button.btn--primary").first.click()  # empty input
    page.wait_for_timeout(300)
    rec("empty link input shows an error", page.locator(".has-error, [role=alert]").count() > 0)
    page.locator("textarea").first.fill(BAD_LINK)
    page.locator("button.btn--primary").first.click()
    page.wait_for_selector("text=/Suspicious|Malicious|Unknown/", timeout=20000)
    t = page.inner_text("body")
    rec("link scanner shows Suspicious for a lookalike on .xyz", "Suspicious" in t)
    rec("link scanner does not show Malicious without threat intel", "Malicious" not in t.split("Limit")[0])
    rec("link scanner says threat intel not configured / not completed", any(w in t.lower() for w in ["not configured", "could not", "not checked", "not completed", "unavailable"]))
    page.screenshot(path=f"{SHOTS}/link-1280.png", full_page=True)
    page.locator("textarea").first.fill("https://www.sbi.co.in/")
    page.locator("button.btn--primary").first.click()
    page.wait_for_timeout(3000)
    t = page.inner_text("body")
    rec("official domain is not 'Malicious'", "Malicious" not in t.split("Limit")[0])

    # 7. responsive / senior / hindi matrix
    for lang in ["en", "hi"]:
        for senior in [False, True]:
            for w in [320, 360, 390, 430, 768, 1280]:
                c = b.new_context(viewport={"width": w, "height": 800})
                pg = c.new_page()
                pg.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
                setup(pg, lang, senior)
                for route in ["/", "/check-message", "/link-scanner"]:
                    pg.goto(BASE + route)
                    pg.wait_for_timeout(150)
                    if route == "/check-message":
                        pg.locator("textarea").first.fill(UPI); pg.locator("button.btn--primary").first.click(); pg.wait_for_timeout(2500)
                    if route == "/link-scanner":
                        pg.locator("textarea").first.fill(BAD_LINK); pg.locator("button.btn--primary").first.click(); pg.wait_for_timeout(2500)
                    ov = overflow(pg)
                    rec(f"no h-overflow {route} {lang} senior={senior} w={w}", ov <= 0, f"overflow {ov}px")
                    if w in (320, 1280) and route != "/":
                        pg.screenshot(path=f"{SHOTS}/{route.strip('/')}-{lang}-{'senior' if senior else 'std'}-{w}.png", full_page=True)
                c.close()
    # 8. Hindi content actually Hindi
    c = b.new_context(viewport={"width": 1280, "height": 900}); pg = c.new_page(); setup(pg, "hi", False)
    pg.goto(BASE + "/link-scanner"); pg.locator("textarea").first.fill(BAD_LINK); pg.locator("button.btn--primary").first.click(); pg.wait_for_timeout(3000)
    ht = pg.inner_text("main")
    import re
    latin = re.findall(r"[A-Za-z]{4,}", re.sub(r"https?://\S+|\S+\.(?:xyz|com|in)\S*", "", ht))
    rec("Hindi link page: mostly Devanagari", len(re.findall(r"[ऀ-ॿ]", ht)) > 8 * max(1, len(latin)) or len(latin) < 25, f"latin words: {latin[:30]}")
    pg.goto(BASE + "/check-message"); pg.locator("textarea").first.fill(UPI); pg.locator("button.btn--primary").first.click(); pg.wait_for_timeout(3000)
    pg.locator("details.engine-details > summary").click(); pg.wait_for_timeout(300)
    ht = pg.inner_text("main")
    rec("Hindi message page uses Hindi labels", "संयुक्त" in ht or "जोखिम" in ht, ht[:0])
    latin = re.findall(r"\b[A-Za-z]{5,}\b", ht)
    print("   latin words left on Hindi message result:", sorted(set(latin))[:40])
    pg.screenshot(path=f"{SHOTS}/message-hindi-1280.png", full_page=True)
    c.close()
    b.close()

json.dump({"results": results, "console_errors": errors}, open(SHOTS + "/../e2e_results.json", "w"), indent=1)
fails = [r for r in results if not r["ok"]]
print(f"\n{len(results)-len(fails)}/{len(results)} passed; {len(errors)} console/page errors")
for e in errors[:10]: print("  ", e)
sys.exit(1 if fails else 0)

"""Brand / organisation data used to spot impersonation.

IMPORTANT: this is NOT a complete list of official websites and is not proof of legitimacy.
It only lets us say "this domain is not the address we know for X, but it talks like X".
`official` entries are registered domains (the part a person buys). `tokens` are the spellings
scammers imitate. Short tokens (<=4 letters) only match as whole words to avoid false alarms.
"""
from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Brand:
    id: str
    name: str
    kind: str                       # retail | telecom | payments | bank | government | scholarship | messaging
    tokens: tuple[str, ...]
    official: frozenset[str]
    official_suffixes: tuple[str, ...] = ()   # e.g. every gov.in domain counts as government


def _b(id, name, kind, tokens, official, suffixes=()):
    return Brand(id, name, kind, tuple(tokens), frozenset(official), tuple(suffixes))


BRANDS: tuple[Brand, ...] = (
    _b("flipkart", "Flipkart", "retail", ["flipkart", "fkrt"], ["flipkart.com", "fkrt.it", "fkrt.cc"]),
    _b("amazon", "Amazon India", "retail", ["amazon", "amzn"],
       ["amazon.in", "amazon.com", "amzn.in", "amzn.to", "a.co", "amazonaws.com", "amazon.co.uk", "amazonpay.in"]),
    _b("jio", "Jio", "telecom", ["jio", "myjio", "jiofiber", "jiopay", "jiomart"],
       ["jio.com", "myjio.com", "jiomart.com", "ril.com", "jiopay.com", "jiofiber.com"]),
    _b("airtel", "Airtel", "telecom", ["airtel"], ["airtel.in", "airtel.com", "airtelbank.com", "wynk.in"]),
    _b("vi", "Vi (Vodafone Idea)", "telecom", ["vodafone", "vodafoneidea", "myvi"],
       ["myvi.in", "vodafoneidea.com", "vodafone.in", "vodafone.com"]),
    _b("bsnl", "BSNL", "telecom", ["bsnl"], ["bsnl.co.in", "bsnl.in"]),
    _b("gpay", "Google Pay", "payments", ["googlepay", "gpay", "googlepe", "gpayindia"],
       ["pay.google.com", "gpay.app.goo.gl"]),
    _b("google", "Google", "retail", ["google"],
       ["google.com", "google.co.in", "goo.gl", "googleapis.com", "gstatic.com", "googleusercontent.com", "youtube.com", "gmail.com"]),
    _b("phonepe", "PhonePe", "payments", ["phonepe", "phonepay", "phonpe"], ["phonepe.com", "phon.pe"]),
    _b("paytm", "Paytm", "payments", ["paytm", "paytmbank", "paytmpay"], ["paytm.com", "paytmbank.com", "paytm.in", "paytm.me"]),
    _b("npci", "NPCI / UPI / BHIM", "payments", ["npci", "bhim", "bhimupi"], ["npci.org.in", "bhimupi.org.in"]),
    _b("sbi", "State Bank of India", "bank", ["sbi", "onlinesbi", "sbicard", "yonosbi", "statebankofindia"],
       ["sbi.co.in", "onlinesbi.sbi", "onlinesbi.com", "sbicard.com", "sbilife.co.in", "sbi.bank.in", "bank.sbi", "sbimf.com"]),
    _b("hdfc", "HDFC Bank", "bank", ["hdfc", "hdfcbank", "hdfclife"],
       ["hdfcbank.com", "hdfc.com", "hdfclife.com", "hdfcbank.bank.in", "hdfcergo.com", "hdfcsec.com"]),
    _b("icici", "ICICI Bank", "bank", ["icici", "icicibank", "iciciprulife", "icicidirect"],
       ["icicibank.com", "icicidirect.com", "iciciprulife.com", "icicilombard.com", "icici.bank.in", "icicibank.co.in"]),
    _b("axis", "Axis Bank", "bank", ["axisbank"], ["axisbank.com", "axis.bank.in", "axismf.com"]),
    _b("kotak", "Kotak Mahindra Bank", "bank", ["kotak", "kotakbank"], ["kotak.com", "kotak.bank.in", "kotaksecurities.com"]),
    _b("pnb", "Punjab National Bank", "bank", ["pnb", "pnbindia"], ["pnbindia.in", "pnb.bank.in"]),
    _b("bob", "Bank of Baroda", "bank", ["bankofbaroda", "bobcard"], ["bankofbaroda.in", "bankofbaroda.com", "bobcard.co.in"]),
    _b("canara", "Canara Bank", "bank", ["canarabank"], ["canarabank.com", "canarabank.bank.in"]),
    _b("union", "Union Bank of India", "bank", ["unionbankofindia"], ["unionbankofindia.co.in", "unionbankonline.co.in"]),
    _b("idfc", "IDFC FIRST Bank", "bank", ["idfcfirstbank", "idfcbank"], ["idfcfirstbank.com"]),
    _b("yes", "YES Bank", "bank", ["yesbank"], ["yesbank.in", "yesbank.com"]),
    _b("indusind", "IndusInd Bank", "bank", ["indusind", "indusindbank"], ["indusind.com", "indusindbank.com"]),
    _b("rbi", "Reserve Bank of India", "government", ["rbi", "rbiindia"], ["rbi.org.in"]),
    _b("uidai", "Aadhaar / UIDAI", "government", ["uidai", "aadhaar", "aadhar"], ["uidai.gov.in"], ("gov.in",)),
    _b("incometax", "Income Tax Dept.", "government", ["incometax", "incometaxindia", "efiling"],
       ["incometax.gov.in", "incometaxindia.gov.in"], ("gov.in",)),
    _b("irctc", "IRCTC", "government", ["irctc"], ["irctc.co.in", "irctc.com", "irctctourism.com"]),
    _b("indiapost", "India Post", "government", ["indiapost"], ["indiapost.gov.in"], ("gov.in",)),
    _b("epfo", "EPFO / PF", "government", ["epfo", "epfindia"], ["epfindia.gov.in", "epfindia.com"], ("gov.in",)),
    _b("digilocker", "DigiLocker / UMANG", "government", ["digilocker", "umang"], ["digilocker.gov.in", "umang.gov.in"], ("gov.in",)),
    _b("govin", "Government of India", "government", ["govt", "sarkari"], ["mygov.in", "india.gov.in", "digitalindia.gov.in"], ("gov.in", "nic.in")),
    _b("nsp", "National Scholarship Portal", "scholarship", ["nsp"], ["scholarships.gov.in"], ("gov.in",)),
    _b("paypal", "PayPal", "payments", ["paypal"], ["paypal.com", "paypal.me"]),
    _b("apple", "Apple", "retail", ["apple", "icloud"], ["apple.com", "icloud.com"]),
    _b("microsoft", "Microsoft", "retail", ["microsoft", "office365"], ["microsoft.com", "office.com", "live.com", "microsoftonline.com"]),
    _b("netflix", "Netflix", "retail", ["netflix"], ["netflix.com", "nflxso.net"]),
    _b("facebook", "Facebook / Instagram", "messaging", ["facebook", "instagram"], ["facebook.com", "instagram.com", "fb.com", "meta.com"]),
    _b("telegram", "Telegram", "messaging", ["telegram"], ["telegram.org", "t.me", "telegram.me"]),
    _b("whatsapp", "WhatsApp", "messaging", ["whatsapp", "whatsap"], ["whatsapp.com", "wa.me", "whatsapp.net"]),
)

# Words a scam page uses to push a person to act. One alone is weak; with a brand mismatch it is strong.
CLAIM_KEYWORDS: dict[str, tuple[str, ...]] = {
    "free_recharge": ("recharge", "freedata", "free-data", "talktime", "5g-offer", "freerecharge"),
    "giveaway": ("spin", "lucky", "winner", "giveaway", "iphone", "wheel", "scratch", "gift", "hamper"),
    "voucher": ("voucher", "coupon", "giftcard", "gift-card"),
    "scholarship": ("scholarship", "yojana", "stipend", "subsidy"),
    "govt_aid": ("subsidy", "yojana", "pension", "relief", "grant", "ration", "pmkisan", "pm-kisan"),
    "kyc": ("kyc", "pan-update", "aadhaar-update", "aadhar-update", "reverify", "re-verify", "verify", "verification"),
    "suspension": ("blocked", "suspend", "suspended", "locked", "deactivate", "expired", "unblock", "restore"),
    "cashback": ("cashback", "reward", "rewards", "bonus", "points", "redeem"),
    "lottery": ("lottery", "kbc", "jackpot", "prize", "lucky-draw", "luckydraw"),
    "discount": ("sale", "offer", "deal", "discount", "clearance", "dhamaka", "bigbillion", "mega"),
    "job": ("jobs", "hiring", "recruitment", "vacancy", "workfromhome", "work-from-home", "earn", "parttime"),
    "refund": ("refund", "chargeback", "reimburse", "claim"),
    "login": ("login", "signin", "secure", "netbanking", "account", "update", "support", "helpdesk", "customercare", "care"),
}
# Scenario groups that make a link look like a *claim* (used with a brand mismatch).
LURE_GROUPS = {"free_recharge", "giveaway", "voucher", "scholarship", "govt_aid", "cashback", "lottery", "discount", "job", "refund"}
ACCOUNT_GROUPS = {"kyc", "suspension", "login"}

BAIT = {w for ws in CLAIM_KEYWORDS.values() for w in ws}


def is_official(brand: Brand, host: str, suffix: str) -> bool:
    """True when `host` is one of the brand's known domains (or a subdomain of one)."""
    if any(host == d or host.endswith("." + d) for d in brand.official):
        return True
    return bool(suffix) and suffix in brand.official_suffixes

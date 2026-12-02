// Plain lists used to look at the TEXT of a link. Links are never opened or visited.
// These are not lists of "official" websites. They only help spot odd-looking addresses.

export const URL_SHORTENERS = [
  'bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'cutt.ly', 'rb.gy', 'shorturl.at',
  'ow.ly', 'tiny.cc', 'rebrand.ly', 'bl.ink', 'buff.ly', 'shorte.st', 'lnkd.in',
]

// Endings that appear often in throw-away or spam websites. A weak sign on its own.
export const RISKY_ENDINGS = ['xyz', 'top', 'club', 'icu', 'buzz', 'click', 'link', 'vip', 'tk', 'ml', 'ga', 'cf', 'gq', 'work', 'rest', 'monster']

// Well-known names that scam websites like to imitate (used to spot look-alike spellings).
export const IMITATED_NAMES = [
  'sbi', 'hdfc', 'hdfcbank', 'icici', 'icicibank', 'axisbank', 'kotak', 'paytm', 'phonepe', 'npci',
  'amazon', 'flipkart', 'google', 'irctc', 'uidai', 'aadhaar', 'incometax', 'indiapost', 'whatsapp',
]

// Words scam websites add next to a well-known name, e.g. "name-kyc-update".
export const BAIT_WORDS = ['kyc', 'verify', 'verification', 'update', 'secure', 'login', 'support', 'refund', 'reward', 'claim', 'care', 'helpdesk', 'account', 'offer', 'bonus', 'alert', 'blocked']

// Everything that can appear after the last dot in an address we try to find in plain text.
export const FINDABLE_ENDINGS = ['com', 'in', 'net', 'org', 'co', 'app', 'apk', 'info', 'online', 'site', 'live', 'shop', 'store', 'cc', 'me', 'io', ...RISKY_ENDINGS]

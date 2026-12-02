// Looks at the TEXT of links found in a message. It never opens, visits or downloads anything.
import { URL_SHORTENERS, RISKY_ENDINGS, IMITATED_NAMES, BAIT_WORDS, FINDABLE_ENDINGS } from '../data/urlSignals.js'

const SECOND_LEVEL = new Set(['co', 'com', 'org', 'net', 'gov', 'ac', 'edu', 'nic'])
const LOOKALIKE_DIGITS = { 0: 'o', 1: 'l', 3: 'e', 5: 's' }

const BARE_DOMAIN = `(?<![@\\w.-])(?:[a-z0-9-]+\\.)+(?:${FINDABLE_ENDINGS.join('|')})\\b(?:/[^\\s<>"')]*)?`
const URL_PATTERN = new RegExp(`(?:https?://|www\\.)[^\\s<>"')]+|${BARE_DOMAIN}`, 'gi')

export function extractUrls(text) {
  const found = new Set()
  for (const match of text.matchAll(URL_PATTERN)) {
    const cleaned = match[0].replace(/[.,;:!?)\]>]+$/, '')
    if (cleaned.length > 3) found.add(cleaned)
    if (found.size >= 10) break
  }
  return [...found]
}

function editDistance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const temp = row[j]
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = temp
    }
  }
  return row[b.length]
}

function lookalikeReason(base) {
  const tokens = [base, ...base.split('-')].filter((t) => t.length >= 3)
  for (const token of tokens) {
    const normalised = token.replace(/[0135]/g, (d) => LOOKALIKE_DIGITS[d])
    for (const name of IMITATED_NAMES) {
      if (token === name) continue
      if (normalised === name) return 'swaps letters for numbers to imitate a well-known name'
      const allowed = name.length >= 8 ? 2 : 1
      if (name.length >= 5 && token.length >= 5 && editDistance(normalised, name) <= allowed && !IMITATED_NAMES.includes(token)) {
        return 'looks like a misspelling of a well-known name'
      }
    }
  }
  for (const name of IMITATED_NAMES) {
    if (base !== name && base.includes(name) && BAIT_WORDS.some((word) => base.includes(word))) {
      return 'adds extra words to a well-known name'
    }
  }
  return null
}

// Returns { url, reasons, suspicious } or null when the text cannot be read as a link.
export function inspectUrl(raw) {
  let parsed
  try {
    parsed = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `http://${raw}`)
  } catch {
    return null
  }
  const host = parsed.hostname.toLowerCase()
  const labels = host.split('.')
  const reasons = []
  let strong = 0
  let weak = 0
  const addStrong = (r) => { reasons.push(r); strong += 1 }
  const addWeak = (r) => { reasons.push(r); weak += 1 }

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) addStrong('uses a number address instead of a normal website name')
  if (URL_SHORTENERS.includes(host)) addStrong('is a shortened link that hides where it goes')
  if (parsed.username || parsed.password) addStrong('contains an “@” that can hide the real website')
  if (labels.some((l) => l.startsWith('xn--'))) addStrong('uses unusual characters that can imitate real letters')

  const isIp = /^\d/.test(host)
  if (!isIp) {
    let baseIndex = labels.length - 2
    if (labels.length >= 3 && SECOND_LEVEL.has(labels[labels.length - 2])) baseIndex = labels.length - 3
    const base = labels[baseIndex] ?? ''
    const lookalike = lookalikeReason(base)
    if (lookalike) addStrong(lookalike)
    if (labels.slice(0, baseIndex).filter((l) => l !== 'www').length >= 3) addWeak('has many parts before the main name')
    if ((base.match(/-/g) || []).length >= 2) addWeak('has many hyphens in the name')
    if (RISKY_ENDINGS.includes(labels[labels.length - 1])) addWeak('ends in an ending often used by spam websites')
  }
  if (raw.length > 75) addWeak('is unusually long')

  return { url: raw, reasons, suspicious: strong > 0 || weak >= 2 }
}

export function findSuspiciousLinks(text) {
  return extractUrls(text).map(inspectUrl).filter((r) => r && r.suspicious)
}

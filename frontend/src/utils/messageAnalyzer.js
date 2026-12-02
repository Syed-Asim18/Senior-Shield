// SeniorShield message analyzer: a transparent, rule-based check that runs in the browser.
// It looks for warning signs, adds up their weights (with caps so repeated words do not
// pile up), and returns a plain object the screen can show. Nothing is sent anywhere.
//
// analyzeMessage(message) -> {
//   score,            number 0-100 (SeniorShield Risk Score, an educational estimate)
//   category,         'low' | 'careful' | 'suspicious' | 'high' | 'very-high'
//   level,            { id, icon, label, summary, note }
//   indicators,       [{ id, title, score, explanation, severity, kind, details }]
//   recommendations,  [string]
//   warnings,         [string]  ("Do NOT" list, empty for low scores)
//   showWarnings      boolean
// }
//
// An AI layer could later be added by merging extra indicators into the same shape.
import { SCAM_RULES, SUSPICIOUS_URL_RULE, COMBINATIONS, GROUP_CAPS, CUR, AMT } from '../data/scamPatterns.js'
import { EXTRA_RULES, EXTRA_COMBINATIONS, EXTRA_ADVICE } from '../data/scamPatternsExtra.js'
import { getRiskLevel } from '../data/riskLevels.js'
import { LEVEL_ADVICE, INDICATOR_ADVICE, DO_NOT_LIST, WARNING_THRESHOLD } from '../data/verifierAdvice.js'
import { findSuspiciousLinks } from './urlAnalyzer.js'
import { HINDI_PATTERNS, HINDI_ALL, HINDI_SAFETY_ADVICE, HINDI_INVEST_PATTERNS } from '../data/scamPatternsHi.js'

const MAX_LENGTH = 5000

function normalise(message) {
  return message
    .normalize('NFKC')
    .slice(0, MAX_LENGTH)
    .replace(/[\u200B-\u200D\uFEFF\u093C]/g, '') // zero-width marks and the Devanagari nukta dot
    .replace(/[‘’]/g, "'")
    .replace(/[ \t]+/g, ' ')
    .toLowerCase()
}

// Removes advice such as "do not share your OTP" so that safety warnings are not mistaken for requests.
const SAFETY_ADVICE = /\b(?:do not|don't|dont|never|should not|shouldn't|must not|not to|please do not|kindly do not|won't|will not)\s+(?:ever\s+)?(?:share|tell|give|disclose|reveal|send|provide|ask|enter|forward)\b[^.!?\n]*|\b(?:share|tell|give)\b[^.!?\n]{0,30}\b(?:with|to)\s+(?:no one|nobody)\b/g
function removeSafetyAdvice(text) {
  return text.replace(SAFETY_ADVICE, ' ').replace(HINDI_SAFETY_ADVICE, ' ')
}

function toNumber(amount, unit) {
  const value = parseFloat(amount.replace(/,/g, ''))
  if (!unit) return value
  if (unit.startsWith('lakh') || unit.startsWith('lac')) return value * 100000
  if (unit.startsWith('crore')) return value * 10000000
  return value * 1000
}

const INVEST_PATTERN = new RegExp(
  String.raw`\binvest\w*\b[^.!?\n]{0,30}?${CUR}(${AMT})\s*(lakhs?|lacs?|crores?|k)?[^.!?\n]{0,70}?\b(?:get|receive|earn|return|become|make|payout|profit|withdraw|back)\b[^.!?\n]{0,30}?${CUR}(${AMT})\s*(lakhs?|lacs?|crores?|k)?`, 'i')

// Extra checks that a plain pattern cannot do.
const CUSTOM_CHECKS = {
  // "Invest 10,000 and get 50,000": the second amount is at least double the first.
  investmentMultiplier(text) {
    const m = text.match(INVEST_PATTERN)
    if (!m) return false
    const put = toNumber(m[1], m[2])
    const get = toNumber(m[3], m[4])
    return put > 0 && get >= put * 2
  },
  // The same idea for Hindi wording.
  investmentMultiplierHindi(text) {
    for (const pattern of HINDI_INVEST_PATTERNS) {
      const m = text.match(pattern)
      if (m && toNumber(m[1]) > 0 && toNumber(m[2]) >= toNumber(m[1]) * 2) return true
    }
    return false
  },
}

function ruleMatches(rule, text, requestText) {
  const source = rule.useRequestText ? requestText : text
  const patterns = [...rule.patterns, ...(HINDI_PATTERNS[rule.id] ?? [])]
  const hit = patterns.some((p) => p.test(source)) || (rule.custom && (CUSTOM_CHECKS[rule.custom](source) || (rule.id === 'unrealistic-returns' && CUSTOM_CHECKS.investmentMultiplierHindi(source))))
  if (!hit) return false
  return (rule.all ?? []).every((list, i) => [...list, ...(HINDI_ALL[rule.id]?.[i] ?? [])].some((p) => p.test(source)))
}

function severityFor(score) {
  if (score >= 25) return 'strong'
  if (score >= 15) return 'medium'
  return 'minor'
}

function shorten(url) {
  return url.length > 50 ? `${url.slice(0, 47)}...` : url
}

// `words` is optional translated wording ({ indicators, levels, levelAdvice, indicatorAdvice, doNot,
// urlReasons }). The detection itself never changes with the language; only the text that is shown.
export function analyzeMessage(message, words = {}) {
  const say = (id, rule) => ({
    title: words.indicators?.[id]?.title ?? rule.title,
    explanation: words.indicators?.[id]?.explanation ?? rule.explanation,
  })
  const text = normalise(typeof message === 'string' ? message : '')
  const requestText = removeSafetyAdvice(text)

  // 1. Detect which warning signs are present (each one counts once, however often a word repeats).
  const detected = []
  const firedIds = new Set()
  const pending = []
  for (const rule of [...SCAM_RULES, ...EXTRA_RULES]) {
    if (rule.requiresAny) pending.push(rule)
    else if (ruleMatches(rule, text, requestText)) { detected.push({ rule }); firedIds.add(rule.id) }
  }
  const badLinks = findSuspiciousLinks(message ?? '')
  if (badLinks.length > 0) {
    detected.push({
      rule: SUSPICIOUS_URL_RULE,
      details: badLinks.map((l) => `${shorten(l.url)} ${l.reasons.length ? `– ${l.reasons.map((r) => words.urlReasons?.[r] ?? r).join('; ')}` : ''}`.trim()),
    })
    firedIds.add(SUSPICIOUS_URL_RULE.id)
  }
  // "Pretending to be" rules only count when they appear together with a request or pressure.
  for (const rule of pending) {
    if (rule.requiresAny.some((id) => firedIds.has(id)) && ruleMatches(rule, text, requestText)) {
      detected.push({ rule }); firedIds.add(rule.id)
    }
  }

  // 2. Score them. Rules in a group share a cap, strongest first.
  const used = {}
  const indicators = detected
    .sort((a, b) => b.rule.weight - a.rule.weight)
    .map(({ rule, details }) => {
      let score = rule.weight
      if (rule.group) {
        const cap = GROUP_CAPS[rule.group]
        score = Math.max(0, Math.min(rule.weight, cap - (used[rule.group] ?? 0)))
        used[rule.group] = (used[rule.group] ?? 0) + score
      }
      return { id: rule.id, ...say(rule.id, rule), score, severity: severityFor(score), kind: 'signal', ...(details && { details }) }
    })

  // 3. Add bonus points when several signs appear together.
  for (const combo of [...COMBINATIONS, ...EXTRA_COMBINATIONS]) {
    if (combo.requires.every((anyOf) => anyOf.some((id) => firedIds.has(id)))) {
      indicators.push({ id: combo.id, ...say(combo.id, combo), score: combo.bonus, severity: severityFor(combo.bonus), kind: 'combination' })
    }
  }

  const score = Math.min(100, indicators.reduce((sum, i) => sum + i.score, 0))
  const baseLevel = getRiskLevel(score)
  const level = { ...baseLevel, ...(words.levels?.find?.((l) => l.id === baseLevel.id) ?? {}) }

  // 4. Advice for this level, plus a tip for each kind of warning sign found.
  const recommendations = [...new Set([
    ...(words.levelAdvice ?? LEVEL_ADVICE)[level.id],
    ...(score >= 21 ? [...firedIds].map((id) => (words.indicatorAdvice ?? { ...INDICATOR_ADVICE, ...EXTRA_ADVICE })[id]).filter(Boolean) : []),
  ])]
  const showWarnings = score >= WARNING_THRESHOLD

  return {
    score,
    category: level.id,
    level,
    indicators,
    recommendations,
    warnings: showWarnings ? (words.doNot ?? DO_NOT_LIST) : [],
    showWarnings,
  }
}

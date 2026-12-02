// Hybrid decision engine: combines THREE independent kinds of evidence into one result.
//
//   1. Rule-based Indian scam indicators (existing engine, runs in the browser)      -> rule.score 0-100
//   2. ML spam prediction (existing trained classifier, Python backend)              -> label + probability
//   3. Link Scanner verdicts for every URL in the message (Python backend)           -> per-URL verdict
//
// It is deliberately NOT an average. The policy (also documented in ARCHITECTURE.md):
//
//   P1  The rule score is a FLOOR. Nothing here can lower it. A low ML probability or a clean link can
//       never cancel a strong UPI / OTP / digital-arrest warning.
//   P2  ML spam is one more source of evidence, but it is a spam/ham model trained on 2000s English
//       SMS, not an Indian fraud detector. Alone it can lift a message to "Be careful" at most
//       (25-35 points) and is explained as "unwanted / spam-like, not necessarily fraud".
//   P3  When BOTH the rules (>=21) and the ML model say "problem" they corroborate each other: +6/+10.
//   P4  Links: the single worst link counts (no stacking). Link points that duplicate the rule
//       engine's own "suspicious-url" indicator are consolidated, not added twice.
//         malicious  -> +40 and floor 81 (Very High)         suspicious -> +25 and floor 41 (Suspicious)
//         unknown    -> +5, only if the message is already flagged by rules or ML
//         no_known_threat -> +0. Never reduces anything; explained as "not proof of safety".
//   P5  Unknown / failed checks never downgrade a suspicious message and never create a "safe" claim.
//   P6  Contradictions (ML says ham but rules or links disagree) are reported, and the stronger
//       Indian-specific evidence decides.
//   P7  Every adjustment is recorded in hybrid.adjustments with a code, so the screen can explain it.
//
// combine(ruleResult, backend, words) -> same shape as analyzeMessage() plus a `hybrid` object.
// backend: null (not asked / pending) | { ok: true, data } | { ok: false, error }
import { getRiskLevel } from '../data/riskLevels.js'
import { LEVEL_ADVICE, DO_NOT_LIST, WARNING_THRESHOLD } from '../data/verifierAdvice.js'
import { RULE_CATEGORY, CLAIM_CATEGORY } from '../data/scamCategories.js'

export const URL_POINTS = { malicious: 40, suspicious: 25, unknown: 5, no_known_threat: 0 }
export const ML_FLOOR_MIN = 25
export const ML_FLOOR_MAX = 35
const RULE_EVIDENCE_MIN = 21 // "Be careful" and above

export function mlBand(p) {
  if (p >= 0.9) return 'strong'
  if (p >= 0.5) return 'moderate'
  if (p >= 0.2) return 'weak'
  return 'low'
}
const WORST = ['malicious', 'suspicious', 'unknown', 'no_known_threat']
const worstVerdict = (urls) => WORST.find((v) => urls.some((u) => u.verdict === v)) ?? null

function categoriesFrom(rule, urls, mlSpam) {
  const found = []
  const add = (c) => { if (c && !found.includes(c)) found.push(c) }
  for (const i of [...rule.indicators].sort((a, b) => b.score - a.score)) add(RULE_CATEGORY[i.id])
  // generic phishing label is weaker than a specific scam type
  const specific = found.filter((c) => c !== 'phishing')
  const out = specific.length ? specific : found
  for (const u of urls) {
    if (u.verdict !== 'suspicious' && u.verdict !== 'malicious') continue
    for (const c of u.brand?.claims ?? []) add(CLAIM_CATEGORY[c])
    if (u.findings.some((f) => f.code === 'gov_claim_wrong_domain')) add('scholarship')
    if (u.brand?.matches?.some((m) => ['bank'].includes(m.kind))) add('bank_impersonation')
    if (!out.length) add('phishing')
  }
  const all = [...new Set([...out, ...found.filter((c) => !out.includes(c)), ...found])]
  const merged = all.length ? all : mlSpam ? ['generic_spam'] : []
  return { primary: merged[0] ?? null, secondary: merged.slice(1, 4) }
}

export function combine(rule, backend, words = {}) {
  const base = { ...rule }
  const ruleSummary = { score: rule.score, category: rule.category, level: rule.level }
  const hybridBase = { rule: ruleSummary, adjustments: [], explain: [], contradictions: [], links: [] }

  // Not asked yet or the backend could not be used: the rule engine result stands on its own.
  if (!backend || !backend.ok) {
    return {
      ...base,
      hybrid: {
        ...hybridBase,
        mode: backend ? 'rules_only' : 'pending',
        backendError: backend?.error?.code ?? null,
        ml: { status: 'unavailable', reason: backend?.error?.code ?? 'pending' },
        combinedScore: rule.score,
        scamCategory: categoriesFrom(rule, [], false).primary,
        secondaryCategories: categoriesFrom(rule, [], false).secondary,
        explain: backend ? [{ code: 'engine_unavailable', params: { reason: backend.error?.code } }, ...ruleExplain(rule)] : ruleExplain(rule),
      },
    }
  }

  const { ml: mlRaw, urls = [] } = backend.data
  const mlOk = mlRaw?.status === 'ok'
  const spam = mlOk && mlRaw.label === 'spam'
  const p = mlOk ? mlRaw.spam_probability : null
  const ruleHasEvidence = rule.score >= RULE_EVIDENCE_MIN
  const adjustments = []
  const explain = [...ruleExplain(rule)]
  const contradictions = []
  let score = rule.score

  // --- ML spam evidence (P2, P3) ----------------------------------------------------------------
  if (!mlOk) {
    explain.push({ code: 'ml_unavailable', params: { reason: mlRaw?.reason } })
  } else if (spam) {
    const floor = ML_FLOOR_MIN + Math.round(((ML_FLOOR_MAX - ML_FLOOR_MIN) * (p - 0.5)) / 0.5)
    if (score < floor) {
      adjustments.push({ code: 'ml_floor', points: floor - score })
      score = floor
    }
    if (ruleHasEvidence) {
      const bonus = p >= 0.9 ? 10 : 6
      adjustments.push({ code: 'agreement', points: bonus })
      score += bonus
      explain.push({ code: 'ml_agrees', params: { p } })
    } else {
      explain.push({ code: 'ml_only_spam', params: { p } })
    }
  } else if (rule.score >= 41) {
    contradictions.push('ml_ham_rules_strong')
    explain.push({ code: 'ml_ham_rules_strong', params: { p } })
  } else if (ruleHasEvidence) {
    contradictions.push('ml_ham_rules_some')
    explain.push({ code: 'ml_ham_rules_some', params: { p } })
  }

  // --- Links (P4, P5) -------------------------------------------------------------------------------
  const worst = worstVerdict(urls)
  if (urls.length) {
    const flagged = ruleHasEvidence || spam
    let pts = worst === 'unknown' && !flagged ? 0 : URL_POINTS[worst] ?? 0
    const duplicated = rule.indicators.find((i) => i.id === 'suspicious-url')?.score ?? 0
    const extra = Math.max(0, pts - duplicated)
    if (extra > 0) {
      adjustments.push({ code: `link_${worst}`, points: extra })
      score += extra
    } else if (pts > 0) {
      adjustments.push({ code: 'link_already_counted', points: 0 })
    }
    if (worst === 'malicious' && score < 81) { adjustments.push({ code: 'floor_malicious_link', points: 81 - score }); score = 81 }
    if (worst === 'suspicious' && score < 41) { adjustments.push({ code: 'floor_suspicious_link', points: 41 - score }); score = 41 }
    explain.push({ code: `links_${worst}`, params: { count: urls.length, bad: urls.filter((u) => ['malicious', 'suspicious'].includes(u.verdict)).length } })
    if (worst === 'no_known_threat' && (ruleHasEvidence || spam)) {
      explain.push({ code: 'link_clear_not_safe' })
      contradictions.push('link_clear_message_flagged')
    }
    if (worst === 'unknown') explain.push({ code: 'links_unverified' })
    if (!mlOk || !spam) {
      if (!spam && mlOk && ['malicious', 'suspicious'].includes(worst)) contradictions.push('ml_ham_link_bad')
    }
  }

  score = Math.max(rule.score, Math.min(100, Math.round(score))) // P1: never below the rule score
  const level = { ...getRiskLevel(score), ...(words.levels?.find?.((l) => l.id === getRiskLevel(score).id) ?? {}) }
  const cats = categoriesFrom(rule, urls, spam)

  // --- Advice for the FINAL level ----------------------------------------------------------------
  const levelAdvice = (words.levelAdvice ?? LEVEL_ADVICE)[level.id]
  const urlAdvice = urls.some((u) => ['malicious', 'suspicious'].includes(u.verdict)) ? [words.urlAdvice?.bad ?? 'Do not open the link in this message.']
    : urls.some((u) => u.verdict === 'unknown') && score >= WARNING_THRESHOLD ? [words.urlAdvice?.unknown ?? 'Do not open links you cannot verify.'] : []
  const ruleTips = rule.recommendations.filter((r) => !(words.levelAdvice ?? LEVEL_ADVICE)[rule.level.id]?.includes(r))
  const recommendations = [...new Set([...urlAdvice, ...levelAdvice, ...ruleTips])]
  const showWarnings = score >= WARNING_THRESHOLD

  return {
    ...base,
    score,
    category: level.id,
    level,
    recommendations,
    showWarnings,
    warnings: showWarnings ? (words.doNot ?? DO_NOT_LIST) : [],
    hybrid: {
      mode: 'hybrid',
      rule: ruleSummary,
      ml: mlOk ? { status: 'ok', label: mlRaw.label, probability: p, threshold: mlRaw.threshold, band: mlBand(p), model: mlRaw.model } : { status: 'unavailable', reason: mlRaw?.reason ?? 'unknown' },
      links: urls,
      linkTruncated: !!backend.data.truncated,
      combinedScore: score,
      adjustments,
      contradictions,
      explain,
      scamCategory: cats.primary,
      secondaryCategories: cats.secondary,
      privacy: backend.data.privacy ?? null,
      backendError: null,
    },
  }
}

function ruleExplain(rule) {
  const strong = rule.indicators.filter((i) => i.kind === 'signal' && i.score >= 25).length
  return rule.score >= RULE_EVIDENCE_MIN
    ? [{ code: 'rules_found', params: { count: rule.indicators.filter((i) => i.kind === 'signal').length, strong } }]
    : [{ code: 'rules_none' }]
}

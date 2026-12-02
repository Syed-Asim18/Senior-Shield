import { describe, it, expect } from 'vitest'
import { analyzeMessage } from '../src/utils/messageAnalyzer.js'
import { combine, mlBand } from '../src/utils/hybridEngine.js'

const ml = (label, p, extra = {}) => ({ status: 'ok', label, spam_probability: p, threshold: 0.5, ...extra })
const ok = (mlBlock, urls = []) => ({ ok: true, data: { ml: mlBlock, urls, url_count: urls.length, truncated: false } })
const url = (verdict, extra = {}) => ({ input: 'http://x.example', verdict, verdict_reason: 'x', risk_score: 50, findings: [], brand: { matches: [], claims: [] }, ...extra })

const UPI = 'I have sent you Rs 5000 by mistake on PhonePe. Please approve the collect request and enter your UPI PIN to receive the money back.'
const OTP = 'Sir, I am calling from your bank. A code has been sent to your phone. Please share the OTP immediately to stop the fraud transaction.'
const PERSONAL = 'Hi beta, I reached home safely. Will call you after dinner.'
const GENERIC_SPAM = 'FREE entry in a weekly competition to win tickets! Text WIN to 80082 now. T&Cs apply. 16+ only. Reply STOP to opt out.'
const run = (text, backend) => combine(analyzeMessage(text), backend)

describe('P1: the rule score is a floor', () => {
  for (const [name, text] of [['UPI', UPI], ['OTP', OTP]]) {
    it(`a very low ML probability cannot cancel a strong ${name} warning`, () => {
      const rule = analyzeMessage(text)
      expect(rule.score).toBeGreaterThanOrEqual(41)
      const r = combine(rule, ok(ml('ham', 0.001)))
      expect(r.score).toBe(rule.score)                       // not lowered, not averaged down
      expect(r.hybrid.contradictions).toContain('ml_ham_rules_strong')
      expect(r.hybrid.explain.map((e) => e.code)).toContain('ml_ham_rules_strong')
    })
  }
  it('a clean link or unknown link can never reduce the result', () => {
    const rule = analyzeMessage(UPI)
    for (const v of ['no_known_threat', 'unknown']) expect(combine(rule, ok(ml('ham', 0.01), [url(v)])).score).toBeGreaterThanOrEqual(rule.score)
  })
  it('is never lower than the rule score for any combination', () => {
    const rule = analyzeMessage(OTP)
    for (const label of ['ham', 'spam']) for (const p of [0, 0.3, 0.6, 1]) for (const v of ['malicious', 'suspicious', 'unknown', 'no_known_threat']) {
      expect(combine(rule, ok(ml(label, p), [url(v)])).score).toBeGreaterThanOrEqual(rule.score)
    }
  })
})

describe('P2: ML spam is evidence, not proof of fraud', () => {
  it('ML spam alone is limited to "Be careful" and labelled generic spam, not fraud', () => {
    const r = run(GENERIC_SPAM, ok(ml('spam', 0.999)))
    expect(r.score).toBeGreaterThanOrEqual(25)
    expect(r.score).toBeLessThanOrEqual(35)
    expect(r.category).toBe('careful')
    expect(r.hybrid.scamCategory).toBe('generic_spam')
    expect(r.hybrid.explain.map((e) => e.code)).toContain('ml_only_spam')
  })
  it('a borderline spam probability gives a smaller lift than a confident one', () => {
    expect(run(GENERIC_SPAM, ok(ml('spam', 0.55))).score).toBeLessThan(run(GENERIC_SPAM, ok(ml('spam', 0.99))).score)
  })
  it('ML ham on a personal message leaves it at Low Risk', () => {
    const r = run(PERSONAL, ok(ml('ham', 0.01)))
    expect(r.score).toBe(0); expect(r.category).toBe('low'); expect(r.hybrid.scamCategory).toBeNull()
  })
})

describe('P3: agreement', () => {
  it('rules + ML spam corroborate each other (higher than either alone)', () => {
    const rule = analyzeMessage(UPI)
    const both = combine(rule, ok(ml('spam', 0.99)))
    expect(both.score).toBeGreaterThan(rule.score)
    expect(both.hybrid.adjustments.map((a) => a.code)).toContain('agreement')
  })
  it('is not a plain average', () => {
    const rule = analyzeMessage(UPI)
    const r = combine(rule, ok(ml('spam', 0.6)))
    expect(r.score).not.toBe(Math.round((rule.score + 60) / 2))
    expect(r.score).toBeGreaterThanOrEqual(rule.score)
  })
})

describe('P4/P5: links', () => {
  it('a malicious link forces Very High Risk even on a bland message', () => {
    const r = run(PERSONAL, ok(ml('ham', 0.01), [url('malicious')]))
    expect(r.score).toBeGreaterThanOrEqual(81); expect(r.category).toBe('very-high')
  })
  it('a suspicious link forces at least Suspicious', () => {
    const r = run(PERSONAL, ok(ml('ham', 0.01), [url('suspicious')]))
    expect(r.score).toBeGreaterThanOrEqual(41)
    expect(r.hybrid.contradictions).toContain('ml_ham_link_bad')
  })
  it('an unknown link adds nothing to an ordinary message', () => {
    expect(run(PERSONAL, ok(ml('ham', 0.01), [url('unknown')])).score).toBe(0)
  })
  it('unknown link inside an already-flagged message adds a small amount and is explained as not safe', () => {
    const rule = analyzeMessage(UPI)
    const r = combine(rule, ok(ml('ham', 0.2), [url('unknown')]))
    expect(r.hybrid.explain.map((e) => e.code)).toContain('links_unverified')
    expect(r.score).toBeGreaterThanOrEqual(rule.score)
  })
  it('a clean link does not make a flagged message safe', () => {
    const r = run(UPI, ok(ml('spam', 0.9), [url('no_known_threat')]))
    expect(r.score).toBeGreaterThanOrEqual(analyzeMessage(UPI).score)
    expect(r.hybrid.explain.map((e) => e.code)).toContain('link_clear_not_safe')
  })
  it('link points already counted by the rule engine are consolidated, not double counted', () => {
    const text = 'Dear customer your SBI account will be blocked. Update KYC now http://sbi-kyc-update.xyz/verify'
    const rule = analyzeMessage(text)
    expect(rule.indicators.some((i) => i.id === 'suspicious-url')).toBe(true)
    const r = combine(rule, ok(ml('spam', 0.95), [url('suspicious')]))
    const adj = r.hybrid.adjustments.find((a) => a.code === 'link_suspicious')
    expect(adj.points).toBe(5)   // 25 link points minus the 20 the rule engine already counted
  })
  it('only the worst link counts and every link stays inspectable', () => {
    const urls = [url('suspicious', { input: 'a' }), url('suspicious', { input: 'b' }), url('malicious', { input: 'c' }), url('no_known_threat', { input: 'd' })]
    const r = run(PERSONAL, ok(ml('ham', 0.02), urls))
    expect(r.hybrid.links).toHaveLength(4)
    expect(r.score).toBeLessThanOrEqual(100)
  })
})

describe('P6/P7: transparency, categories, individual results', () => {
  it('keeps individual engine outputs available', () => {
    const rule = analyzeMessage(UPI)
    const r = combine(rule, ok(ml('spam', 0.97, { model: { name: 'm' } }), [url('suspicious')]))
    expect(r.hybrid.rule.score).toBe(rule.score)
    expect(r.hybrid.ml).toMatchObject({ status: 'ok', label: 'spam', probability: 0.97, band: 'strong' })
    expect(r.hybrid.links).toHaveLength(1)
    expect(r.indicators).toEqual(rule.indicators)          // rule indicators untouched
    expect(r.hybrid.combinedScore).toBe(r.score)
  })
  it('identifies scam categories from specific rules', () => {
    expect(run(UPI, ok(ml('spam', 0.9))).hybrid.scamCategory).toBe('upi_fraud')
    expect(run('This is CBI. You are under digital arrest. Transfer money to the RBI safe account. Do not tell anyone.', ok(ml('spam', 0.5))).hybrid.scamCategory).toBe('digital_arrest')
  })
  it('derives a category from link claims when the text is bland', () => {
    const u = url('suspicious', { brand: { matches: [], claims: ['free_recharge'] } })
    expect(run(PERSONAL, ok(ml('ham', 0.1), [u])).hybrid.scamCategory).toBe('telecom_offer')
  })
  it('recommendations follow the FINAL level', () => {
    const r = run(PERSONAL, ok(ml('ham', 0.01), [url('malicious')]))
    expect(r.showWarnings).toBe(true); expect(r.warnings.length).toBeGreaterThan(0)
    expect(r.recommendations[0]).toMatch(/link/i)
  })
  it('mlBand thresholds', () => {
    expect([0.95, 0.7, 0.3, 0.05].map(mlBand)).toEqual(['strong', 'moderate', 'weak', 'low'])
  })
})

describe('fallbacks (P5): failed or missing engines never invent a result', () => {
  const rule = analyzeMessage(UPI)
  it('pending (no backend answer yet) returns the rule result unchanged', () => {
    const r = combine(rule, null)
    expect(r.score).toBe(rule.score); expect(r.hybrid.mode).toBe('pending'); expect(r.hybrid.ml.status).toBe('unavailable')
  })
  for (const code of ['backend_unavailable', 'timeout', 'invalid_response', 'rate_limited', 'model_unavailable']) {
    it(`backend error "${code}" -> rules only, no fake ML numbers`, () => {
      const r = combine(rule, { ok: false, error: { code } })
      expect(r.score).toBe(rule.score); expect(r.hybrid.mode).toBe('rules_only'); expect(r.hybrid.backendError).toBe(code)
      expect(r.hybrid.ml.probability).toBeUndefined(); expect(r.hybrid.links).toEqual([])
    })
  }
  it('model unavailable but links fine: link results still count, ML is marked unavailable', () => {
    const r = combine(analyzeMessage(PERSONAL), { ok: true, data: { ml: { status: 'unavailable', reason: 'missing' }, urls: [url('malicious')] } })
    expect(r.score).toBeGreaterThanOrEqual(81)
    expect(r.hybrid.ml).toEqual({ status: 'unavailable', reason: 'missing' })
    expect(r.hybrid.explain.map((e) => e.code)).toContain('ml_unavailable')
  })
  it('scores stay within 0..100 and integers', () => {
    const r = run('This is CBI digital arrest. Share OTP and UPI PIN now. Pay Rs 5000 to safe account. Click http://x.xyz', ok(ml('spam', 1), [url('malicious')]))
    expect(r.score).toBeLessThanOrEqual(100); expect(Number.isInteger(r.score)).toBe(true)
  })
})

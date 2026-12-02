import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import { analyzeMessage } from '../src/utils/messageAnalyzer.js'
import { EXTRA_RULES } from '../src/data/scamPatternsExtra.js'
import { SCAM_RULES } from '../src/data/scamPatterns.js'

const golden = JSON.parse(fs.readFileSync(new URL('./golden/rule-engine.golden.json', import.meta.url)))
const fixtures = JSON.parse(fs.readFileSync(new URL('../../shared/fixtures/messages.json', import.meta.url)))

describe('original rule engine is preserved (golden snapshot taken from the unmodified module)', () => {
  it('never loses or re-scores an original indicator on any of the 45 golden messages', () => {
    for (const [key, text] of Object.entries(golden.texts)) {
      const now = analyzeMessage(text).indicators.map((i) => `${i.id}:${i.score}`)
      const missing = golden.results[key].ids.filter((x) => !now.includes(x))
      expect(missing, key).toEqual([])
    }
  })
  it('messages with no new-rule hit score exactly as before', () => {
    const extraIds = new Set([...EXTRA_RULES.map((r) => r.id), 'combo-digital-arrest'])
    let unchanged = 0
    for (const [key, text] of Object.entries(golden.texts)) {
      const r = analyzeMessage(text)
      if (r.indicators.some((i) => extraIds.has(i.id))) continue
      expect(r.score, key).toBe(golden.results[key].score)
      unchanged++
    }
    expect(unchanged).toBeGreaterThan(30)
  })
  it('only the additive rules changed a score', () => {
    const extraIds = new Set([...EXTRA_RULES.map((r) => r.id), 'combo-digital-arrest'])
    for (const [key, text] of Object.entries(golden.texts)) {
      const r = analyzeMessage(text)
      if (r.score !== golden.results[key].score) expect(r.indicators.some((i) => extraIds.has(i.id)), key).toBe(true)
    }
  })
  it('all 19 original rule ids still exist unchanged in count', () => {
    expect(SCAM_RULES.length).toBe(18) // + suspicious-url rule kept separately = 19 ids
  })
})

describe('message scenarios (rule engine only)', () => {
  // spam-generic-2 is plain promotional spam with no Indian scam pattern: the ML model's job, not the rules'.
  const ML_ONLY = new Set(['spam-generic-1', 'spam-generic-2', 'link-multi-1'])  // prize-call spam / link-only risk: handled by ML and the link scanner
  for (const m of fixtures) {
    it(`${m.id} (${m.cat})`, () => {
      const r = analyzeMessage(m.text)
      if (m.expect === 'safe') expect(r.score, JSON.stringify(r.indicators.map((i) => i.id))).toBeLessThanOrEqual(20)
      else if (!ML_ONLY.has(m.id)) expect(r.score).toBeGreaterThanOrEqual(21)
    })
  }
  const expectCat = {
    'scholar-1': 'fake-scholarship', 'scholar-2': 'fake-scholarship', 'telecom-1': 'fake-telecom-offer', 'telecom-2': 'fake-telecom-offer',
    'digital-arrest-1': 'digital-arrest', 'digital-arrest-2': 'digital-arrest', 'whatsapp-1': 'whatsapp-takeover', 'recovery-1': 'recovery-agent',
    'loan-1': 'fake-loan', 'shop-fake-1': 'fake-shopping-offer', 'upi-2': 'qr-payment-scam', 'job-1': 'task-job-scam',
  }
  for (const [id, rule] of Object.entries(expectCat)) {
    it(`new rule ${rule} fires on ${id}`, () => {
      expect(analyzeMessage(fixtures.find((m) => m.id === id).text).indicators.map((i) => i.id)).toContain(rule)
    })
  }
  it('genuine bank / shopping / personal messages stay Low Risk', () => {
    for (const m of fixtures.filter((x) => x.expect === 'safe')) expect(analyzeMessage(m.text).category, m.id).toBe('low')
  })
  it('advice text such as "do not share your OTP" is not treated as a request', () => {
    expect(analyzeMessage('123456 is your OTP. Do not share this OTP with anyone. -SBI').score).toBeLessThanOrEqual(20)
  })
})

describe('new rules avoid obvious false positives', () => {
  const calm = [
    'Your Jio recharge of Rs 299 was successful. Enjoy unlimited calls. Thank you for choosing Jio.',
    'The scholarship committee meets on Friday. Please bring your documents to the office.',
    'Aunty, I will help you recover the photos from your old phone this weekend.',
    'Our Diwali sale: up to 70% off on kitchen items at the store. See you in the shop!',
    'Loan EMI of Rs 4,200 is due on 5th. Pay through the HDFC app. Thank you.',
    'Please scan the QR code at the counter to pay for your order.',
  ]
  for (const text of calm) it(text.slice(0, 40), () => expect(analyzeMessage(text).score).toBeLessThanOrEqual(20))
})

describe('Hindi rule detection', () => {
  it('flags Hindi digital arrest and KYC messages', () => {
    expect(analyzeMessage('आप डिजिटल अरेस्ट में हैं। किसी को न बताएं और सेफ अकाउंट में पैसे ट्रांसफर करें।').score).toBeGreaterThanOrEqual(61)
    expect(analyzeMessage(fixtures.find((m) => m.id === 'hindi-kyc').text).score).toBeGreaterThanOrEqual(41)
  })
})

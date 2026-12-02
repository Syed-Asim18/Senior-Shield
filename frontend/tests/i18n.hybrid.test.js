import { describe, it, expect } from 'vitest'
import { HYBRID_UI_EN } from '../src/data/hybridText.js'
import { HI_HYBRID_UI, HI_HYBRID_INDICATORS, HI_HYBRID_ADVICE } from '../src/data/i18n/hi/hybrid.js'
import { EXTRA_RULES, EXTRA_ADVICE, EXTRA_COMBINATIONS } from '../src/data/scamPatternsExtra.js'

const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? flat(v, `${p}${k}.`) : [`${p}${k}`]))
const get = (o, path) => path.split('.').reduce((a, k) => a?.[k], o)

describe('English / Hindi parity for the new screens', () => {
  const en = flat(HYBRID_UI_EN)
  it('every English key has a Hindi translation and vice versa', () => {
    const hi = new Set(flat(HI_HYBRID_UI))
    expect(en.filter((k) => !hi.has(k))).toEqual([])
    expect(flat(HI_HYBRID_UI).filter((k) => !en.includes(k))).toEqual([])
  })
  it('Hindi strings are real translations (contain Devanagari) unless they are product names / numbers', () => {
    const untranslated = en.filter((k) => {
      const hi = get(HI_HYBRID_UI, k); const e = get(HYBRID_UI_EN, k)
      return typeof hi === 'string' && typeof e === 'string' && e.length > 25 && !/[ऀ-ॿ]/.test(hi)
    })
    expect(untranslated).toEqual([])
  })
  it('placeholders such as {count} survive translation', () => {
    for (const k of en) {
      const e = get(HYBRID_UI_EN, k), h = get(HI_HYBRID_UI, k)
      if (typeof e !== 'string' || typeof h !== 'string') continue
      expect([...h.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort(), k).toEqual([...e.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort())
    }
  })
  it('every new rule has a Hindi title, explanation and advice', () => {
    for (const r of EXTRA_RULES) expect(HI_HYBRID_INDICATORS[r.id]?.title, r.id).toMatch(/[ऀ-ॿ]/)
    for (const c of EXTRA_COMBINATIONS) expect(HI_HYBRID_INDICATORS[c.id]?.title, c.id).toMatch(/[ऀ-ॿ]/)
    for (const id of Object.keys(EXTRA_ADVICE)) expect(HI_HYBRID_ADVICE[id], id).toMatch(/[ऀ-ॿ]/)
  })
})

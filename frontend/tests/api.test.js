import { describe, it, expect, vi, afterEach } from 'vitest'
import { analyzeCombined, analyzeLinks, getHealth } from '../src/services/api.js'

const json = (status, body) => ({ ok: status < 400, status, json: async () => body })
const goodUrl = { input: 'x', verdict: 'unknown', findings: [], risk_score: 0 }
afterEach(() => vi.unstubAllGlobals())

describe('api client never throws and never invents a result', () => {
  it('network failure -> backend_unavailable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    expect(await analyzeCombined('hello')).toEqual({ ok: false, error: { code: 'backend_unavailable' } })
  })
  it('timeout -> timeout', async () => {
    vi.stubGlobal('fetch', vi.fn((_u, o) => new Promise((_, rej) => o.signal.addEventListener('abort', () => rej(Object.assign(new Error('a'), { name: 'AbortError' }))))))
    const r = await analyzeLinks('a.com', { timeoutMs: 20 })
    expect(r.error.code).toBe('timeout')
  })
  it('malformed JSON / wrong shape -> invalid_response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => { throw new Error('bad') } }))
    expect((await analyzeCombined('hi')).error.code).toBe('invalid_response')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(200, { ml: { status: 'ok', label: 'spam', spam_probability: 7 }, urls: [] })))
    expect((await analyzeCombined('hi')).error.code).toBe('invalid_response')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(200, { ml: { status: 'ok', label: 'spam', spam_probability: 0.5 }, urls: [{ verdict: 'safe' }] })))
    expect((await analyzeCombined('hi')).error.code).toBe('invalid_response')
  })
  it('429 -> rate_limited, 5xx -> server_error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(429, {})))
    expect((await analyzeCombined('hi')).error.code).toBe('rate_limited')
    // a bare 500 is what the dev proxy returns when the backend is down -> treated as unavailable
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(500, {})))
    expect((await analyzeCombined('hi')).error.code).toBe('backend_unavailable')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(500, { error: { code: 'internal_error' } })))
    expect((await analyzeCombined('hi')).error.code).toBe('server_error')
  })
  it('valid response passes through; credentials are omitted; no API key header is sent', async () => {
    const f = vi.fn().mockResolvedValue(json(200, { ml: { status: 'unavailable', reason: 'missing' }, urls: [goodUrl] }))
    vi.stubGlobal('fetch', f)
    const r = await analyzeCombined('see a.com')
    expect(r.ok).toBe(true); expect(r.data.urls).toHaveLength(1)
    const opts = f.mock.calls[0][1]
    expect(opts.credentials).toBe('omit')
    expect(JSON.stringify(opts.headers || {}).toLowerCase()).not.toMatch(/key|authorization/)
  })
  it('health maps failure to an error result', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('x')))
    expect((await getHealth()).ok).toBe(false)
  })
})

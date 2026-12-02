// Client for the SeniorShield Python backend (ML spam prediction + Link Scanner).
//
// Every function resolves to { ok: true, data } or { ok: false, error: { code } } and NEVER throws,
// so the screens can always fall back to the in-browser rule engine.
//
// error.code values: 'backend_unavailable' (cannot connect / offline), 'timeout', 'invalid_response',
// 'rate_limited', 'too_long', 'empty_input', 'invalid_url', 'no_url_found', 'model_unavailable',
// 'server_error', 'invalid_request'.
//
// No API keys exist in the browser. Threat-intelligence keys live only in the backend environment.
const BASE = (import.meta.env?.VITE_API_BASE ?? '').replace(/\/$/, '')
export const DEFAULT_TIMEOUT_MS = 15000
const VERDICTS = ['malicious', 'suspicious', 'no_known_threat', 'unknown']

const fail = (code, extra = {}) => ({ ok: false, error: { code, ...extra } })

function validUrlReport(r) {
  return r && typeof r === 'object' && VERDICTS.includes(r.verdict) && Array.isArray(r.findings) && typeof r.risk_score === 'number'
}
function validMl(m) {
  if (!m || typeof m !== 'object') return false
  if (m.status === 'ok') return ['spam', 'ham'].includes(m.label) && typeof m.spam_probability === 'number' && m.spam_probability >= 0 && m.spam_probability <= 1
  return m.status === 'unavailable'
}
const SHAPES = {
  combined: (d) => validMl(d?.ml) && Array.isArray(d?.urls) && d.urls.every(validUrlReport),
  link: (d) => Array.isArray(d?.urls) && d.urls.length > 0 && d.urls.every(validUrlReport),
  message: (d) => validMl(d?.ml) && d.ml.status === 'ok',
  health: (d) => d && typeof d === 'object' && typeof d.status === 'string' && d.model && typeof d.model === 'object',
}

async function call(path, { body, method = 'POST', shape, timeoutMs, signal } = {}) {
  timeoutMs = timeoutMs ?? DEFAULT_TIMEOUT_MS
  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => { timedOut = true; controller.abort() }, timeoutMs)
  signal?.addEventListener?.('abort', () => controller.abort())
  try {
    const res = await fetch(`${BASE}${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
      credentials: 'omit',
      cache: 'no-store',
    })
    let data = null
    try { data = await res.json() } catch { /* not JSON */ }
    if (!res.ok) {
      const code = data?.error?.code
      if (res.status === 429) return fail('rate_limited', { retryAfter: data?.error?.retry_after })
      if (res.status === 503) return fail(code ?? 'model_unavailable', { reason: data?.error?.reason })
      if (res.status === 502 || res.status === 504 || (res.status >= 500 && !code)) return fail('backend_unavailable', { status: res.status })
      if (res.status >= 500) return fail('server_error', { status: res.status })
      return fail(code ?? 'invalid_request', { status: res.status })
    }
    if (!shape(data)) return fail('invalid_response')
    return { ok: true, data }
  } catch (e) {
    if (timedOut) return fail('timeout')
    if (e?.name === 'AbortError') return fail('aborted')
    return fail('backend_unavailable')   // network down, refused, DNS, CORS, dev proxy cannot reach backend
  } finally {
    clearTimeout(timer)
  }
}

export const analyzeCombined = (message, opts = {}) =>
  call('/api/analyze/combined', { body: { message, use_threat_intel: opts.useThreatIntel ?? true, resolve_redirects: opts.resolveRedirects ?? true }, shape: SHAPES.combined, signal: opts.signal, timeoutMs: opts.timeoutMs })

export const analyzeLinks = (input, opts = {}) =>
  call('/api/analyze/link', { body: { input, use_threat_intel: opts.useThreatIntel ?? true, resolve_redirects: opts.resolveRedirects ?? true }, shape: SHAPES.link, signal: opts.signal, timeoutMs: opts.timeoutMs })

export const getHealth = (opts = {}) => call('/api/health', { method: 'GET', shape: SHAPES.health, timeoutMs: 5000, signal: opts.signal })

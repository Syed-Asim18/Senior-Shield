// Used ONLY when the Python backend cannot be reached. It reuses the existing in-browser URL
// inspector (utils/urlAnalyzer.js) and produces a report in the same shape as the backend's, clearly
// marked `local: true`. It can never say "no known threat": it cannot check any database, the
// secure connection or short-link destinations, so the best it can return is "unknown".
import { extractUrls, inspectUrl } from './urlAnalyzer.js'

export function localLinkReports(input, max = 10) {
  const text = (input ?? '').trim()
  let urls = extractUrls(text)
  if (urls.length === 0 && text && !/\s/.test(text)) urls = [text] // a single bare token: try it as a link
  return urls.slice(0, max).map((raw) => {
    const r = inspectUrl(raw)
    if (!r) {
      return { input: raw, valid: false, local: true, verdict: 'unknown', verdict_reason: 'invalid_url', risk_score: 0,
        findings: [{ code: 'invalid_url', severity: 'info', points: 0, params: {} }], domain: null, brand: { matches: [], official: null, claims: [] },
        redirects: { attempted: false }, tls: { checked: false }, threat_intel: [], checks_incomplete: ['invalid_url'], recommended_action: 'verify_independently' }
    }
    let host = ''
    try { host = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `http://${raw}`).hostname } catch { /* ignore */ }
    return {
      input: raw, valid: true, local: true, normalized_url: raw,
      verdict: r.suspicious ? 'suspicious' : 'unknown',
      verdict_reason: r.suspicious ? 'local_signs' : 'unverified',
      risk_score: r.suspicious ? 40 : 0,
      findings: r.reasons.map((text2) => ({ code: 'local_reason', severity: 'medium', points: 0, params: { text: text2 } })),
      domain: { host, unicode_host: null, registered_domain: null, subdomain: null, suffix: null, is_ip: /^\d/.test(host), scheme: null, port: null, uses_https_in_link: /^https:/i.test(raw), is_shortener: false, shared_hosting: false },
      brand: { matches: [], official: null, claims: [] },
      redirects: { attempted: false }, tls: { checked: false }, threat_intel: [],
      checks_incomplete: ['network_checks_disabled', 'no_reputation_check_completed'],
      recommended_action: r.suspicious ? 'do_not_open_verify' : 'verify_independently',
    }
  })
}

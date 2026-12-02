import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import LinkReport from '../components/LinkReport'
import ScannerTabs from '../components/ScannerTabs'
import { useBundle } from '../context/LanguageContext'
import { analyzeLinks, getHealth } from '../services/api'
import { localLinkReports } from '../utils/linkFallback'

const MAX_LENGTH = 5000
// Errors where the backend is the problem. The in-browser basic check is shown instead.
const FALLBACK_CODES = new Set(['backend_unavailable', 'timeout', 'invalid_response', 'server_error'])

export default function LinkScannerPage() {
  const { ui } = useBundle()
  const t = ui.linkScanner
  const location = useLocation()
  const [input, setInput] = useState(location.state?.prefill ?? '')
  const [fromMessage, setFromMessage] = useState(!!location.state?.fromMessage)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [outcome, setOutcome] = useState(null) // { reports, truncated, offline, errorCode }
  const [checkCount, setCheckCount] = useState(0)
  const [intel, setIntel] = useState({ known: false, names: [] })
  const [useIntel, setUseIntel] = useState(true)
  const textareaRef = useRef(null)
  const headingRef = useRef(null)
  const abortRef = useRef(null)

  // Which reputation services the server has switched on (never any keys). Failure is fine.
  useEffect(() => {
    const c = new AbortController()
    getHealth({ signal: c.signal }).then((r) => {
      if (r.ok) setIntel({ known: true, names: Object.entries(r.data.threat_intel ?? {}).filter(([, v]) => v.configured).map(([k]) => k) })
    })
    return () => { c.abort(); abortRef.current?.abort() }
  }, [])

  useEffect(() => {
    if (outcome) { headingRef.current?.focus({ preventScroll: true }); headingRef.current?.scrollIntoView({ block: 'start' }) }
  }, [checkCount]) // eslint-disable-line react-hooks/exhaustive-deps

  const edit = (v) => { setInput(v); setError(''); setOutcome(null); setFromMessage(false); abortRef.current?.abort(); setLoading(false) }

  const check = async () => {
    if (input.trim() === '') { setError(t.emptyError); setOutcome(null); textareaRef.current?.focus(); return }
    setError('')
    abortRef.current?.abort()
    const c = new AbortController()
    abortRef.current = c
    setLoading(true)
    setOutcome(null)
    const res = await analyzeLinks(input, { useThreatIntel: useIntel, signal: c.signal })
    if (c.signal.aborted) return
    setLoading(false)
    if (res.ok) {
      setOutcome({ reports: res.data.urls, truncated: res.data.truncated, offline: false })
    } else if (FALLBACK_CODES.has(res.error.code)) {
      const reports = localLinkReports(input)
      if (reports.length === 0) { setError(t.errors.invalid_url); return }
      setOutcome({ reports, truncated: false, offline: true, errorCode: res.error.code })
    } else {
      setError(t.errors[res.error.code] ?? t.errors.invalid_request)
      return
    }
    setCheckCount((n) => n + 1)
  }

  const clear = () => { edit(''); textareaRef.current?.focus() }
  const pick = (ex) => { setInput(ex.text); setError(''); setOutcome(null); setFromMessage(false); textareaRef.current?.focus({ preventScroll: true }) }

  const intelNames = intel.names.map((n) => t.sourceNames[n] ?? n).join(', ')

  return (
    <>
      <section className="verifier-header" aria-labelledby="link-title">
        <div className="container">
          <p className="badge badge--caution">{t.badge}</p>
          <h1 id="link-title">{t.title}</h1>
          <p className="verifier-header__lead">{t.lead}</p>
          <ScannerTabs />
        </div>
      </section>

      <section className="section section--tight" aria-labelledby="steps-title">
        <div className="container">
          <h2 id="steps-title" className="visually-hidden">{t.steps.title}</h2>
          <ol className="big-steps">
            {['one', 'two', 'three'].map((k, i) => (
              <li key={k} className="big-steps__item">
                <span className="big-steps__num" aria-hidden="true">{i + 1}</span>
                <span><strong>{t.steps[k][0]}</strong><br />{t.steps[k][1]}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section section--tight" aria-labelledby="link-input-title">
        <div className="container">
          <div className="message-box">
            <h2 id="link-input-title" className="visually-hidden">{t.inputTitle}</h2>
            <label htmlFor="link-text" className="message-box__label">{t.label}</label>
            {fromMessage && <p className="message-box__notice">{t.fromMessage}</p>}
            <textarea
              id="link-text" ref={textareaRef} className={`message-box__input${error ? ' has-error' : ''}`} rows={4}
              value={input} onChange={(e) => edit(e.target.value)} placeholder={t.placeholder} maxLength={MAX_LENGTH}
              autoComplete="off" autoCapitalize="off" spellCheck={false} aria-invalid={error ? 'true' : undefined}
              aria-describedby={`link-hint${error ? ' link-error' : ''}`}
            />
            <p id="link-hint" className="message-box__hint">{t.charCount(input.length, MAX_LENGTH)} {t.neverOpen}</p>

            <div className="intel-option">
              <label className="intel-option__label">
                <input type="checkbox" checked={useIntel} onChange={(e) => setUseIntel(e.target.checked)} disabled={intel.known && intel.names.length === 0} />
                <span>{t.optionIntelLabel}</span>
              </label>
              <p className="muted intel-option__note">{intel.known ? (intel.names.length ? t.optionIntelWho(intelNames) : t.optionIntelNone) : ''}</p>
            </div>

            {error && <p id="link-error" className="field-error" role="alert"><span aria-hidden="true">⚠️</span> {error}</p>}
            {loading && <p className="message-box__notice" role="status" aria-live="polite">⏳ {t.checking}</p>}

            <div className="verifier-actions">
              <button type="button" className="btn btn--primary" onClick={check} disabled={loading} aria-busy={loading}>
                <span aria-hidden="true">🔗</span> {t.check}
              </button>
              <button type="button" className="btn btn--secondary" onClick={clear}>{t.clear}</button>
            </div>
          </div>
        </div>
      </section>

      {outcome && (
        <section className="section section--tight" aria-labelledby="link-result-title">
          <div className="container">
            <h2 id="link-result-title" ref={headingRef} tabIndex={-1} className="result-heading">{t.resultTitle}</h2>
            {outcome.offline && (
              <div className="callout callout--caution" role="status">
                <p className="callout__title">ℹ️ {t.offline.title}</p>
                <p>{t.offline.text}</p>
                <p className="muted">{t.errors[outcome.errorCode]}</p>
              </div>
            )}
            {outcome.truncated && <p className="callout callout--info">{t.tooMany(outcome.reports.length)}</p>}
            {outcome.reports.map((r, i) => <LinkReport key={`${r.input}-${i}`} report={r} index={i + 1} total={outcome.reports.length} />)}
            <div className="callout callout--info">
              <h3 className="callout__title">{t.limitations.title}</h3>
              <p>{t.limitations.text}</p>
              <p className="verifier-links">{t.tryMessage} <Link to="/check-message">{t.messageLink}</Link></p>
            </div>
          </div>
        </section>
      )}

      <section className="section section--tight" aria-labelledby="link-examples-title">
        <div className="container">
          <h2 id="link-examples-title" className="section__title">{t.exampleTitle}</h2>
          <ul className="example-chips">
            {t.examples.map((ex) => (
              <li key={ex.id}><button type="button" className="btn btn--secondary" onClick={() => pick(ex)}>{ex.label}</button></li>
            ))}
          </ul>
        </div>
      </section>
    </>
  )
}

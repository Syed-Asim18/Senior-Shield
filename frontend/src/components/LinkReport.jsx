import { Link } from 'react-router-dom'
import { useBundle } from '../context/LanguageContext'

const RISK_CLASS = { malicious: 'very-high', suspicious: 'high', unknown: 'careful', no_known_threat: 'low' }
const SEV_ICON = { high: '🔴', medium: '🟠', low: '🟡', info: 'ℹ️' }

// Translates one finding. `local_reason` carries text from the in-browser fallback inspector.
function useFindingText() {
  const { ui, verifier } = useBundle()
  const f = ui.linkScanner.findings
  return (finding) => {
    if (finding.code === 'local_reason') return verifier.urlReasons?.[finding.params.text] ?? finding.params.text
    const fn = f[finding.code]
    return fn ? fn(finding.params ?? {}) : finding.code
  }
}

function Row({ label, children }) {
  return (
    <div className="kv">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

function DomainPanel({ report }) {
  const t = useBundle().ui.linkScanner
  const d = report.domain
  if (!d) return null
  const yn = (v) => (v ? t.domain.yes : t.domain.no)
  return (
    <dl className="kv-list">
      <Row label={t.domain.host}><code>{d.host}</code></Row>
      {d.unicode_host && <Row label={t.domain.readable}><code>{d.unicode_host}</code></Row>}
      {d.is_ip ? <Row label={t.domain.ip}>{t.domain.yes}</Row> : <Row label={t.domain.registered}><code>{d.registered_domain}</code></Row>}
      {!d.is_ip && <Row label={t.domain.subdomain}>{d.subdomain ? <code>{d.subdomain}</code> : t.domain.none}</Row>}
      {d.suffix && <Row label={t.domain.suffix}><code>.{d.suffix}</code></Row>}
      <Row label={t.domain.https}>{yn(d.uses_https_in_link)}</Row>
      <Row label={t.domain.shortener}>{yn(d.is_shortener)}</Row>
      {d.shared_hosting && <Row label={t.domain.sharedHosting}>{t.domain.yes}</Row>}
    </dl>
  )
}

function BrandPanel({ report }) {
  const t = useBundle().ui.linkScanner
  const { brand } = report
  const matches = brand?.matches ?? []
  const claims = (brand?.claims ?? []).filter((c) => t.brand.claims[c] && c !== 'login')
  return (
    <>
      {brand?.official && <p className="callout callout--info">{t.brand.official(brand.official.name)}</p>}
      {matches.length > 0 ? <p><strong>{t.brand.possible(matches.map((m) => m.name).join(', '))}</strong></p>
        : !brand?.official && <p>{t.brand.none}</p>}
      {claims.length > 0 && <p>{t.brand.claimsLabel}: {claims.map((c) => t.brand.claims[c]).join(', ')}.</p>}
    </>
  )
}

function RedirectPanel({ report }) {
  const t = useBundle().ui.linkScanner.redirects
  const r = report.redirects
  if (!r?.attempted) return <p>{t.none}</p>
  return (
    <>
      {r.blocked && <p className="callout callout--danger">{t.blocked(r.blocked)}</p>}
      {r.error && <p>{t.error[r.error] ?? r.error}</p>}
      {r.chain?.length > 0 && (
        <>
          <p><strong>{t.chain}</strong></p>
          <ol className="chain-list">{r.chain.map((c, i) => <li key={i}><code>{c.url}</code>{c.status ? ` (${c.status})` : ''}</li>)}</ol>
        </>
      )}
      {r.final_url && <p>{t.final}: <code>{r.final_url}</code></p>}
      {r.download && <p className="callout callout--danger">{t.download}</p>}
      <p className="muted">{t.pageNotOpened}</p>
    </>
  )
}

function TlsPanel({ report }) {
  const t = useBundle().ui.linkScanner.tls
  const x = report.tls
  if (!x?.checked) return <p>{x?.blocked ? t.blocked : t.notChecked}</p>
  const c = x.certificate
  return (
    <>
      <p>{x.valid ? t.valid : x.https_available ? t.invalid : t.unavailable}</p>
      {c && (
        <dl className="kv-list">
          {c.issuer && <Row label={t.issuer}>{c.issuer}</Row>}
          {c.not_before && <Row label={t.validFrom}>{c.not_before}{c.days_valid_so_far != null ? ` (${t.daysOld(c.days_valid_so_far)})` : ''}</Row>}
          {c.not_after && <Row label={t.validUntil}>{c.not_after}</Row>}
        </dl>
      )}
      <p className="muted">{t.httpsNotProof}</p>
    </>
  )
}

function IntelPanel({ report }) {
  const t = useBundle().ui.linkScanner
  const rows = report.threat_intel ?? []
  const asked = rows.filter((r) => r.status !== 'not_configured')
  if (asked.length === 0) {
    const off = rows.some((r) => r.detail?.reason === 'disabled_by_user')
    return <p>{off ? t.intel.disabledByUser : t.intel.none}</p>
  }
  return (
    <>
      <ul className="plain-list">
        {rows.filter((r) => r.status !== 'not_configured').map((r) => (
          <li key={r.source}>
            <strong>{t.sourceNames[r.source] ?? r.source}</strong>: {t.intel.status[r.status] ?? r.status}
            {r.source === 'virustotal' && r.detail?.engines ? ` (${t.intel.engines(r.detail.malicious ?? 0, r.detail.suspicious ?? 0, r.detail.engines)})` : ''}
          </li>
        ))}
      </ul>
      {asked.some((r) => r.source === 'google_safe_browsing' && ['clear', 'listed'].includes(r.status)) && <p className="muted">{t.intel.attribution}</p>}
      <p className="muted">{t.intel.note}</p>
    </>
  )
}

function IncompleteList({ report }) {
  const t = useBundle().ui.linkScanner
  const items = (report.checks_incomplete ?? []).map((code) => {
    const m = /^intel_(google_safe_browsing|virustotal|phishtank)_(.+)$/.exec(code)
    if (m) return t.incomplete.intelFailed(t.sourceNames[m[1]], t.intel.status[m[2]] ?? m[2])
    return t.incomplete[code] ?? code
  })
  if (!items.length) return null
  return (
    <div className="result-block">
      <h3>{t.sections.incomplete}</h3>
      <ul className="plain-list">{items.map((x) => <li key={x}>{x}</li>)}</ul>
    </div>
  )
}

// One URL's full report. `compact` is used inside the message report.
export default function LinkReport({ report, index = 1, total = 1, compact = false, showScanLink = false }) {
  const { ui } = useBundle()
  const t = ui.linkScanner
  const findingText = useFindingText()
  const v = t.verdict[report.verdict]
  const findings = (report.findings ?? []).filter((f) => f.code !== 'https_not_proof' || report.verdict !== 'unknown')
  const dest = report.destination

  return (
    <article className={`link-report link-report--${report.verdict}`} aria-label={`${t.reportFor(index, total)}: ${v.label}`}>
      <div className={`risk-card risk-card--${RISK_CLASS[report.verdict]}`}>
        <p className="risk-card__label">{t.reportFor(index, total)}</p>
        <p className="risk-card__level"><span aria-hidden="true">{v.icon}</span> {v.label}</p>
        <p className="link-report__url"><span className="muted">{t.analysedDomain}: </span><code>{report.domain?.unicode_host ?? report.domain?.host ?? report.input}</code></p>
        <p className="risk-card__summary">{v.summary}</p>
        <p className="risk-card__note">{t.reasonText[report.verdict_reason] ?? ''}</p>
        {report.valid && <p className="risk-card__disclaimer">{t.scoreLabel(report.risk_score)}</p>}
        {report.local && <p className="risk-card__disclaimer">{t.offline.verdictNote}</p>}
      </div>

      <div className="result-block">
        <h3>{t.sections.what}</h3>
        <p className="action-line"><strong>{v.action}</strong></p>
        {report.verdict !== 'no_known_threat' && report.verdict !== 'unknown' && (
          <Link to="/emergency" className="btn btn--secondary">{ui.verifier.goEmergency}</Link>
        )}
        {showScanLink && report.valid && <p><Link to="/link-scanner" state={{ prefill: report.input, fromMessage: true }}>{ui.hybrid.seeLink}</Link></p>}
      </div>

      {findings.length > 0 && (
        <div className="result-block">
          <h3>{t.sections.findings}</h3>
          <ul className="indicator-list">
            {findings.map((f, i) => (
              <li key={`${f.code}-${i}`} className={`indicator indicator--${f.severity === 'high' ? 'strong' : f.severity === 'medium' ? 'medium' : 'minor'}`}>
                <p className="indicator__text"><span aria-hidden="true">{SEV_ICON[f.severity]}</span> <span className="indicator__kind">{t.severity[f.severity]}</span> {findingText(f)}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {dest && (
        <div className="result-block">
          <h3>{t.resolvedTo}</h3>
          <p><code>{dest.normalized_url ?? dest.input}</code> — <strong>{t.verdict[dest.verdict].label}</strong></p>
        </div>
      )}

      {!compact && (
        <>
          <div className="result-block"><h3>{t.sections.domain}</h3><DomainPanel report={report} /></div>
          <div className="result-block"><h3>{t.sections.brand}</h3><BrandPanel report={report} /></div>
          <div className="result-block"><h3>{t.sections.redirects}</h3><RedirectPanel report={report} /></div>
          <div className="result-block"><h3>{t.sections.tls}</h3><TlsPanel report={report} /></div>
          <div className="result-block"><h3>{t.sections.intel}</h3><IntelPanel report={report} /></div>
        </>
      )}
      <IncompleteList report={report} />
    </article>
  )
}

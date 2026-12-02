import { useBundle } from '../context/LanguageContext'
import LinkReport from './LinkReport'

// Notice shown while the extra checks run, or when they could not be used.
export function HybridStatus({ loading, hybrid }) {
  const { ui } = useBundle()
  const t = ui.hybrid
  if (loading) {
    return (
      <div className="callout callout--info hybrid-status" role="status" aria-live="polite">
        <p className="callout__title">⏳ {t.runningTitle}</p>
        <p>{t.running}</p>
      </div>
    )
  }
  if (hybrid?.mode === 'rules_only') {
    return (
      <div className="callout callout--caution hybrid-status" role="status">
        <p className="callout__title">ℹ️ {t.fallbackTitle}</p>
        <p>{t.fallbackText}</p>
        <p className="muted">{t.backendErrors[hybrid.backendError] ?? hybrid.backendError}</p>
      </div>
    )
  }
  return null
}

// Scam type, plain-language explanation, contradictions and score adjustments.
export function HybridSummary({ hybrid }) {
  const { ui } = useBundle()
  const t = ui.hybrid
  if (!hybrid || hybrid.mode === 'pending') return null
  const cat = hybrid.scamCategory
  return (
    <div className="result-block hybrid-summary">
      <h3>{t.combinedTitle}</h3>
      <p className="hybrid-summary__lead">{t.combinedLead}</p>
      <p className="hybrid-summary__type">
        <strong>{t.scamTypeLabel}: </strong>
        {cat ? t.categories[cat] : t.scamTypeNone}
        {hybrid.secondaryCategories?.length > 0 && <span className="muted"> · {t.alsoLooksLike}: {hybrid.secondaryCategories.map((c) => t.categories[c]).join(', ')}</span>}
      </p>
      <h4 className="hybrid-summary__sub">{t.simpleTitle}</h4>
      <ul className="plain-list">
        {hybrid.explain.map((e, i) => {
          const fn = t.explain[e.code]
          return <li key={`${e.code}-${i}`}>{fn ? fn(e.params ?? {}) : e.code}</li>
        })}
      </ul>
      {hybrid.contradictions.length > 0 && (
        <div className="callout callout--info">
          <p className="callout__title">⚖️ {t.contradictions.title}</p>
          <ul className="plain-list">{hybrid.contradictions.map((c) => <li key={c}>{t.contradictions[c]}</li>)}</ul>
        </div>
      )}
    </div>
  )
}

function Panel({ title, children }) {
  return (
    <section className="engine-panel">
      <h4 className="engine-panel__title">{title}</h4>
      {children}
    </section>
  )
}

// The three engines, one panel each, so the individual results stay inspectable.
export function EngineBreakdown({ result }) {
  const { ui } = useBundle()
  const t = ui.hybrid
  const { hybrid } = result
  if (!hybrid || hybrid.mode !== 'hybrid') return null
  const { ml, links, adjustments } = hybrid
  const signals = result.indicators.filter((i) => i.kind === 'signal').length
  return (
    <details className="result-block engine-details">
      <summary className="engine-details__summary">{t.showDetails}</summary>
      <h3>{t.howTitle}</h3>

      <Panel title={`1. ${t.engines.rule}`}>
        <p className="muted">{t.rulePanel.lead}</p>
        <p><strong>{t.rulePanel.score(hybrid.rule.score)}</strong> · {hybrid.rule.level.label}</p>
        {signals === 0 && <p>{t.rulePanel.none}</p>}
      </Panel>

      <Panel title={`2. ${t.engines.ml}`}>
        <p className="muted">{t.mlPanel.lead}</p>
        {ml.status === 'ok' ? (
          <>
            <p><strong>{ml.label === 'spam' ? t.mlPanel.spam : t.mlPanel.ham}</strong> · {t.mlPanel.prob(ml.probability)}</p>
            <div className="prob-bar" role="img" aria-label={t.mlPanel.prob(ml.probability)}><span style={{ width: `${Math.round(ml.probability * 100)}%` }} /></div>
            <p>{t.mlPanel.bands[ml.band]}</p>
            <p className="muted">{t.mlPanel.caveat}</p>
          </>
        ) : (
          <>
            <p><strong>{t.mlPanel.unavailableTitle}</strong></p>
            <p>{t.mlPanel.unavailable[ml.reason] ?? t.mlPanel.unavailable.unknown}</p>
          </>
        )}
      </Panel>

      <Panel title={`3. ${t.engines.links}`}>
        <p className="muted">{t.linksPanel.lead}</p>
        {links.length === 0 ? <p>{t.linksPanel.none}</p> : (
          <>
            <p><strong>{t.linksPanel.count(links.length)}</strong>{hybrid.linkTruncated ? ` · ${t.linksPanel.truncated}` : ''}</p>
            {links.map((u, i) => <LinkReport key={u.input + i} report={u} index={i + 1} total={links.length} compact showScanLink />)}
          </>
        )}
      </Panel>

      {adjustments.some((a) => a.points >= 0 && t.adjustments[a.code]) && (
        <Panel title={t.why}>
          <ul className="plain-list">
            {adjustments.map((a, i) => t.adjustments[a.code] && <li key={`${a.code}-${i}`}>{t.adjustments[a.code](a.points)}</li>)}
          </ul>
        </Panel>
      )}
    </details>
  )
}

import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useBundle } from '../context/LanguageContext'

export default function ScamGuidancePanel({ scam }) {
  const headingRef = useRef(null)
  const { ui, emergencyLinks } = useBundle()
  const links = emergencyLinks[scam.id]
  const t = ui.emergency

  // When a situation is chosen, bring its guidance into view and move focus to its heading
  // so keyboard and screen-reader users land on the new content.
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
    headingRef.current?.scrollIntoView({ block: 'start' })
  }, [scam.id])

  return (
    <section className="section section--tight" aria-labelledby="guidance-title">
      <div className="container">
        <article className="guidance">
          <h2 id="guidance-title" ref={headingRef} tabIndex={-1} className="guidance__title">
            <span aria-hidden="true">{scam.icon}</span> {scam.title}
          </h2>

          {scam.intro && <p className="guidance__intro">{scam.intro}</p>}

          {scam.note && (
            <div className="callout callout--info">
              <strong>{scam.note.title}</strong>
              <p>{scam.note.text}</p>
            </div>
          )}

          {scam.warningSigns && (
            <div className="guidance__block">
              <h3>⚠️ {t.warningSigns}</h3>
              <ul className="check-list check-list--caution">
                {scam.warningSigns.map((sign) => <li key={sign}>{sign}</li>)}
              </ul>
            </div>
          )}

          <div className="guidance__block">
            <h3>{t.whatToDo}</h3>
            <ol className="step-list">
              {scam.immediateActions.map((step) => <li key={step}>{step}</li>)}
            </ol>
          </div>

          <div className="guidance__columns">
            <div className="guidance__block guidance__block--danger">
              <h3>{t.doNotTitle}</h3>
              <ul className="check-list check-list--danger">
                {scam.doNot.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
            <div className="guidance__block guidance__block--safe">
              <h3>{t.keepTitle}</h3>
              <ul className="check-list check-list--safe">
                {scam.evidence.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          </div>

          {links && (
            <div className="guidance__links" role="group" aria-label={t.relatedTitle}>
              <h3>{t.relatedTitle}</h3>
              <div className="guidance__links-row">
                <Link to={`/report?type=${links.report}`} className="btn btn--primary">{t.relatedReport}</Link>
                {links.card && <Link to={`/safety-cards?card=${links.card}`} className="btn btn--secondary">{t.relatedCard}</Link>}
              </div>
            </div>
          )}

          {scam.relatedModule && (
            <Link to={scam.relatedModule.path} className="btn btn--primary guidance__related">
              {scam.relatedModule.label}
            </Link>
          )}
        </article>
      </div>
    </section>
  )
}

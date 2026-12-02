import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import OfficialLinks from './toolkit/OfficialLinks'
import { useBundle } from '../context/LanguageContext'

// One Scam Safety Card. Every card has the same seven parts, in the same order, so it is easy to scan.
export default function SafetyCard({ card, prev, next, onSelect }) {
  const { ui } = useBundle()
  const t = ui.cards
  const headingRef = useRef(null)

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
    headingRef.current?.scrollIntoView({ block: 'start' })
  }, [card.id])

  return (
    <section className="section section--tight" aria-labelledby="sc-title">
      <div className="container">
        <article className="sc-card">
          <h2 id="sc-title" ref={headingRef} tabIndex={-1} className="sc-card__title">
            <span aria-hidden="true">{card.icon}</span> {card.title}
          </h2>

          <section className="sc-block" aria-labelledby="sc-looks">
            <h3 id="sc-looks">{t.sections.looksLike}</h3>
            <p className="sc-lead">{card.looksLike}</p>
          </section>

          {card.explainer && (
            <section className="sc-block" aria-labelledby="sc-explainer">
              <h3 id="sc-explainer">{t.sections.explainer}</h3>
              <dl className="sc-explainer">
                {card.explainer.map((row) => (
                  <div key={row.term} className="sc-explainer__row">
                    <dt>{row.term}</dt>
                    <dd>{row.meaning}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          <section className="sc-block" aria-labelledby="sc-signs">
            <h3 id="sc-signs">⚠️ {t.sections.signs}</h3>
            <ul className="check-list check-list--caution">
              {card.signs.map((s) => <li key={s}>{s}</li>)}
            </ul>
          </section>

          <div className="sc-columns">
            <section className="sc-block sc-block--safe" aria-labelledby="sc-do">
              <h3 id="sc-do">✔ {t.sections.doTitle}</h3>
              <ul className="check-list check-list--safe">
                {card.doList.map((s) => <li key={s}>{s}</li>)}
              </ul>
            </section>
            <section className="sc-block sc-block--danger" aria-labelledby="sc-dont">
              <h3 id="sc-dont">✖ {t.sections.dontTitle}</h3>
              <ul className="check-list check-list--danger sc-dont">
                {card.dontList.map((d) => (
                  <li key={d.text}>
                    <span>
                      {d.text}
                      <span className="sc-why"><strong>{t.why}</strong> {d.why}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <section className="sc-block" aria-labelledby="sc-acted">
            <h3 id="sc-acted">{t.sections.acted}</h3>
            {card.acted.map((entry, i) => (
              <details key={entry.id} className="tk-acted__item" open={i === 0}>
                <summary>{entry.title}</summary>
                <ol className="step-list">{entry.steps.map((s) => <li key={s}>{s}</li>)}</ol>
              </details>
            ))}
            <p className="sc-nopromise">{t.noPromise}</p>
          </section>

          <section className="sc-block sc-block--evidence" aria-labelledby="sc-evidence">
            <h3 id="sc-evidence">📌 {t.sections.evidence}</h3>
            <ul className="check-list check-list--safe">
              {card.evidence.map((s) => <li key={s}>{s}</li>)}
            </ul>
          </section>

          <div className="sc-block">
            <OfficialLinks ids={card.help.links} headingId="sc-help" title={t.sections.help} lead={false} />
            {card.help.text.length > 0 && (
              <ul className="check-list check-list--safe sc-helptext">
                {card.help.text.map((s) => <li key={s}>{s}</li>)}
              </ul>
            )}
          </div>

          <div className="sc-cta">
            <Link to={`/report?type=${card.report}`} className="btn btn--primary">{t.prepare}</Link>
            <Link to="/check-message" className="btn btn--secondary">{t.checkMessage}</Link>
            <Link to="/emergency" className="btn btn--secondary">{t.emergency}</Link>
          </div>

          <nav className="sc-pager" aria-label={t.title}>
            <button type="button" className="btn btn--secondary" onClick={() => onSelect(prev.id)}>
              <span aria-hidden="true">‹</span> {t.prev}: {prev.title}
            </button>
            <button type="button" className="btn btn--secondary" onClick={() => onSelect(next.id)}>
              {t.next}: {next.title} <span aria-hidden="true">›</span>
            </button>
          </nav>
        </article>
      </div>
    </section>
  )
}

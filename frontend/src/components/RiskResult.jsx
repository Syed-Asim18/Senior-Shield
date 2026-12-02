import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import RiskMeter from './RiskMeter'
import IndicatorList from './IndicatorList'
import { HybridStatus, HybridSummary, EngineBreakdown } from './HybridPanels'
import { useBundle } from '../context/LanguageContext'

// `focusKey` changes only when the person presses "Check Message", so changing the language
// updates the words without jumping the page.
export default function RiskResult({ result, focusKey, loading = false }) {
  const headingRef = useRef(null)
  const { ui } = useBundle()
  const t = ui.verifier
  const { score, level, indicators, recommendations, warnings, showWarnings } = result

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
    headingRef.current?.scrollIntoView({ block: 'start' })
  }, [focusKey])

  return (
    <section className="section section--tight" aria-labelledby="result-title">
      <div className="container">
        <h2 id="result-title" ref={headingRef} tabIndex={-1} className="result-heading">{t.resultTitle}</h2>

        <div className={`risk-card risk-card--${level.id}`}>
          <p className="risk-card__label">{t.scoreLabel}</p>
          <p className="risk-card__score">
            <span className="risk-card__number">{score}</span> / 100
          </p>
          <p className="risk-card__level">
            <span aria-hidden="true">{level.icon}</span> {level.label}
          </p>
          <RiskMeter score={score} level={level} />
          <p className="risk-card__summary">{level.summary}</p>
          <p className="risk-card__note">{level.note}</p>
          <p className="risk-card__disclaimer">{t.disclaimer}</p>
        </div>

        <HybridStatus loading={loading} hybrid={result.hybrid} />
        <HybridSummary hybrid={result.hybrid} />

        <div className="result-block">
          <h3>{result.hybrid?.mode === 'hybrid' ? ui.hybrid.engines.rule : t.whyTitle}</h3>
          <IndicatorList indicators={indicators} />
        </div>

        <EngineBreakdown result={result} />

        <div className="result-block">
          <h3>{t.whatToDo}</h3>
          <ol className="step-list">
            {recommendations.map((r) => <li key={r}>{r}</li>)}
          </ol>
          {showWarnings ? (
            <Link to="/emergency" className="btn btn--primary result-block__button">{t.scammedBtn}</Link>
          ) : (
            <p className="result-block__link">
              {t.alreadyShared} <Link to="/emergency">{t.goEmergency}</Link>
            </p>
          )}
        </div>

        {showWarnings && (
          <div className="donot-card" role="group" aria-labelledby="donot-title">
            <h3 id="donot-title">{t.doNot}</h3>
            <ul className="check-list check-list--danger">
              {warnings.map((w) => <li key={w}>{w}</li>)}
            </ul>
            <p className="donot-card__more">
              {t.cardsLead} <Link to="/safety-cards">{t.cardsBtn}</Link>
            </p>
          </div>
        )}
      </div>
    </section>
  )
}

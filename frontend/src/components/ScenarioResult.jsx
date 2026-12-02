import { useEffect, useRef } from 'react'
import { useBundle } from '../context/LanguageContext'

export default function ScenarioResult({ scenario, choiceId, isLast, onNext }) {
  const headingRef = useRef(null)
  const { sim, ui } = useBundle()
  const genuine = scenario.type === 'genuine'
  const chosen = scenario.choices.find((c) => c.id === choiceId)
  const safe = choiceId === scenario.correctChoice || choiceId === 'unsure'
  const bestIndex = scenario.choices.findIndex((c) => c.id === scenario.correctChoice)
  const best = scenario.choices[bestIndex]
  const signs = genuine ? scenario.genuineSigns : scenario.warningSigns

  // Bring the explanation into view and move focus to it for keyboard and screen-reader users.
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
    headingRef.current?.scrollIntoView({ block: 'start' })
  }, [])

  return (
    <section className={`sim-result ${safe ? 'sim-result--safe' : 'sim-result--risk'}`} aria-labelledby="sim-result-title">
      <h3 id="sim-result-title" ref={headingRef} tabIndex={-1} className="sim-result__title">
        {safe ? `✅ ${sim.goodTitle}` : `⚠️ ${sim.riskTitle}`}
      </h3>
      <p className="sim-result__lead">
        {safe ? (choiceId === 'unsure' ? sim.unsureBody : sim.goodBody) : sim.riskBody}
      </p>
      {!safe && chosen?.whyRisky && <p>{chosen.whyRisky}</p>}
      {choiceId !== scenario.correctChoice && (
        <p>
          <strong>{sim.safestChoice} {ui.common.letters[bestIndex]}:</strong> {best.text}
        </p>
      )}

      <div className={`sim-result__reveal ${genuine ? 'sim-result__reveal--genuine' : ''}`}>
        <p><strong>{genuine ? sim.revealGenuine : sim.revealScam}</strong></p>
        {genuine && <p>{sim.revealVerify}</p>}
      </div>

      <h4>{sim.whyTitle}</h4>
      <p>{scenario.explanation}</p>

      <h4>{genuine ? sim.genuineTitle : sim.warningTitle}</h4>
      <ul className={`check-list ${genuine ? 'check-list--safe' : 'check-list--caution'}`}>
        {signs.map((sign) => <li key={sign}>{sign}</li>)}
      </ul>

      <div className="callout callout--info">
        <strong>{sim.safestTitle}</strong>
        <p>{scenario.safestAction}</p>
      </div>
      {!safe && <p className="sim-result__habit">{sim.betterHabit}</p>}

      <button type="button" className="btn btn--primary" onClick={onNext}>
        {isLast ? sim.seeSummary : sim.next}
      </button>
    </section>
  )
}

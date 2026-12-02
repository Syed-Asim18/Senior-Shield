import { Link } from 'react-router-dom'
import { useEffect, useRef } from 'react'
import { useBundle } from '../context/LanguageContext'

export default function SimulatorSummary({ scenarios, answers, onRestart }) {
  const headingRef = useRef(null)
  const { sim } = useBundle()
  const total = scenarios.length
  const genuineCount = scenarios.filter((s) => s.type === 'genuine').length
  const isSafe = (s) => answers[s.id] === s.correctChoice || answers[s.id] === 'unsure'
  const safeCount = scenarios.filter(isSafe).length

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
    headingRef.current?.scrollIntoView({ block: 'start' })
  }, [])

  return (
    <section className="sim-summary" aria-labelledby="summary-title">
      <h2 id="summary-title" ref={headingRef} tabIndex={-1} className="sim-summary__title">{sim.summaryTitle}</h2>
      <p className="sim-summary__lead">{sim.summaryLead(total, total - genuineCount, genuineCount)}</p>
      <p className="sim-summary__score">{sim.safeDecisions(safeCount, total)}</p>
      <p className="sim-summary__remember">{sim.remember}</p>
      <p>{sim.summaryNote}</p>

      <h3>{sim.reviewTitle}</h3>
      <ul className="sim-summary__list">
        {scenarios.map((s) => (
          <li key={s.id}>
            <span className="sim-summary__mark">{isSafe(s) ? sim.safeMark : sim.riskMark}</span>
            <span>{s.category}: {s.title}</span>
          </li>
        ))}
      </ul>

      <div className="sim-summary__actions">
        <button type="button" className="btn btn--primary" onClick={onRestart}>{sim.again}</button>
        <Link to="/learn" className="btn btn--secondary">{sim.learnMore}</Link>
        <Link to="/check-message" className="btn btn--secondary">{sim.checkMessage}</Link>
        <Link to="/emergency" className="btn btn--secondary">{sim.getHelp}</Link>
      </div>
    </section>
  )
}

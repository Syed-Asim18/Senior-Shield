import { Link } from 'react-router-dom'
import { useBundle } from '../context/LanguageContext'

// The four things SeniorShield helps with: Learn, Practice, Check, Get Help.
export default function JourneySteps() {
  const { ui } = useBundle()
  const { home } = ui
  return (
    <section className="section section--tight" aria-labelledby="journey-title">
      <div className="container">
        <h2 id="journey-title">{home.journeyTitle}</h2>
        <p className="section-subtitle">{home.journeyLead}</p>
        <ol className="journey">
          {home.journey.map((step, index) => (
            <li key={step.id}>
              <Link to={step.path} className={`journey-card journey-card--${step.id}`}>
                <span className="journey-card__number">{index + 1}</span>
                <span className="journey-card__icon" aria-hidden="true">{step.icon}</span>
                <span className="journey-card__title">{step.title}</span>
                <span className="journey-card__text">{step.text}</span>
                <span className="journey-card__cta">{step.cta}</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

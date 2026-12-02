import { Link } from 'react-router-dom'
import ActionCard from './ActionCard'
import { useBundle } from '../context/LanguageContext'

export default function LearnNextSteps() {
  const { edu, actionCards, ui } = useBundle()
  const { nextPractice, nextCheck, nextAct } = edu
  const badge = actionCards.find((c) => c.id === 'emergency')?.badge
  return (
    <section className="section section--tight" aria-labelledby="next-title">
      <div className="container">
        <h2 id="next-title">{edu.nextTitle}</h2>
        <p className="section-subtitle">{edu.nextLead}</p>
        <div className="action-grid">
          <ActionCard {...nextPractice} path="/simulator" variant="safe" />
          <ActionCard {...nextCheck} path="/check-message" variant="primary" />
          <ActionCard {...nextAct} path="/emergency" variant="danger" badge={badge} />
        </div>
        <div className="callout callout--info learn-cards-link">
          <strong>{ui.cards.learnTitle}</strong>
          <p>{ui.cards.learnText}</p>
          <Link to="/safety-cards" className="btn btn--secondary">{ui.cards.learnCta}</Link>
        </div>
      </div>
    </section>
  )
}

import ActionCard from '../components/ActionCard'
import HelplineCard from '../components/HelplineCard'
import SafetyReminder from '../components/SafetyReminder'
import JourneySteps from '../components/JourneySteps'
import { useBundle } from '../context/LanguageContext'

export default function HomePage() {
  const { ui, actionCards } = useBundle()
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="container">
          <h1 id="hero-title" className="hero__title">{ui.home.heroTitle}</h1>
          <p className="hero__lead">{ui.home.heroLead}</p>
          <div className="action-grid">
            {actionCards.map((card) => (
              <ActionCard key={card.id} {...card} />
            ))}
          </div>
        </div>
      </section>
      <JourneySteps />
      <HelplineCard />
      <SafetyReminder />
    </>
  )
}

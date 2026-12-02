import { useBundle } from '../context/LanguageContext'

export default function EmergencyActionFlow() {
  const { ui, emergency } = useBundle()
  return (
    <section className="section section--tight" aria-labelledby="flow-title">
      <div className="container">
        <h2 id="flow-title">{ui.emergency.flowTitle}</h2>
        <ol className="flow">
          {emergency.steps.map((step) => (
            <li key={step.id} className="flow__step">
              <span className="flow__icon" aria-hidden="true">{step.icon}</span>
              <span className="flow__text">{step.text}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

import { useBundle } from '../context/LanguageContext'

export default function DontPanicCard() {
  const { ui, emergency } = useBundle()
  return (
    <section className="section" aria-labelledby="panic-title">
      <div className="container">
        <div className="panic-card">
          <h2 id="panic-title">{ui.emergency.panicTitle}</h2>
          <p>{ui.emergency.panicText}</p>
          <ul className="rule-grid">
            {emergency.quickRules.map((rule) => (
              <li key={rule.id} className="rule">
                <span className="rule__icon" aria-hidden="true">{rule.icon}</span>
                <h3 className="rule__title">{rule.title}</h3>
                <p>{rule.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

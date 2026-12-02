import { useBundle } from '../context/LanguageContext'

export default function GoldenRules() {
  const { edu, learn } = useBundle()
  return (
    <section className="section" aria-labelledby="rules-title">
      <div className="container">
        <h2 id="rules-title">{edu.rulesTitle}</h2>
        <p className="section-subtitle">{edu.rulesLead}</p>
        <ol className="rules-grid">
          {learn.rules.map((rule, index) => (
            <li key={rule.id} className="rule-card">
              <p className="rule-card__number">{edu.ruleLabel} {index + 1}</p>
              <span className="rule-card__icon" aria-hidden="true">{rule.icon}</span>
              <h3 className="rule-card__title">{rule.title}</h3>
              <p className="rule-card__text">{rule.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

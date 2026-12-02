import { useBundle } from '../context/LanguageContext'

export default function ExampleMessages({ onPick }) {
  const { ui, verifier } = useBundle()
  const t = ui.verifier
  return (
    <section className="section section--tight" aria-labelledby="examples-title">
      <div className="container">
        <h2 id="examples-title">{t.examplesTitle}</h2>
        <p className="section-subtitle">{t.examplesLead}</p>
        <ul className="scam-grid">
          {verifier.examples.map((example) => (
            <li key={example.id}>
              <button type="button" className="scam-option example" onClick={() => onPick(example)}>
                <span className="scam-option__icon" aria-hidden="true">{example.icon}</span>
                <span className="scam-option__text">
                  <span className="scam-option__title">{example.title}</span>
                  <span className="example__kind">{example.kind === 'scam' ? t.exScam : t.exGenuine}</span>
                  <span className="scam-option__desc">“{example.text}”</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

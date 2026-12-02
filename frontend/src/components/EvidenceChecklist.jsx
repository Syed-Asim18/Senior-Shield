import { useState } from 'react'
import { useBundle } from '../context/LanguageContext'

// A simple reminder list. Ticks live only on this screen: nothing is saved or sent anywhere.
// Ticks are remembered by position, so they stay ticked if the language is changed.
export default function EvidenceChecklist() {
  const [checked, setChecked] = useState(() => new Set())
  const { ui, emergency } = useBundle()
  const items = emergency.evidenceItems

  const toggle = (index) => {
    setChecked((prev) => {
      const next = new Set(prev)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }

  return (
    <section className="section section--tight" aria-labelledby="evidence-title">
      <div className="container">
        <div className="evidence">
          <h2 id="evidence-title">{ui.emergency.evidenceTitle}</h2>
          <p>{ui.emergency.evidenceLead}</p>
          <ul className="evidence__list">
            {items.map((item, index) => (
              <li key={index}>
                <label className="evidence__item">
                  <input type="checkbox" checked={checked.has(index)} onChange={() => toggle(index)} />
                  <span>{item}</span>
                </label>
              </li>
            ))}
          </ul>
          <p className="evidence__count" aria-live="polite">
            {ui.emergency.evidenceCount(checked.size, items.length)}
          </p>
        </div>
      </div>
    </section>
  )
}

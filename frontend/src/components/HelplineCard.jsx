import { useBundle } from '../context/LanguageContext'

export default function HelplineCard() {
  const { helpline, ui } = useBundle()
  return (
    <section className="helpline" aria-labelledby="helpline-title">
      <div className="container helpline__inner">
        <div>
          <h2 id="helpline-title" className="helpline__title">{helpline.title}</h2>
          <p className="helpline__number" aria-label="1930">{helpline.number}</p>
          <p className="helpline__note">{helpline.note}</p>
        </div>
        <a className="btn btn--call" href={`tel:${helpline.number}`}>
          <span aria-hidden="true">📞</span> {ui.emergency.callNumber(helpline.number)}
        </a>
      </div>
    </section>
  )
}

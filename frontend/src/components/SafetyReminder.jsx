import { useBundle } from '../context/LanguageContext'

export default function SafetyReminder() {
  const { reminders, ui } = useBundle()
  return (
    <section className="section" aria-labelledby="remember-title">
      <div className="container">
        <div className="reminder">
          <h2 id="remember-title" className="reminder__title">{ui.home.reminderTitle}</h2>
          <ul className="reminder__list">
            {reminders.map((item) => (
              <li key={item.id}>
                <span className="reminder__mark" aria-hidden="true">✔</span>
                <span>{item.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

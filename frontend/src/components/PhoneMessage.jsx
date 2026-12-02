import { useBundle } from '../context/LanguageContext'

// A phone-style card that shows a practice message or call. It is plain text only:
// nothing in it is a real link or button, and it is clearly labelled as simulated.
export default function PhoneMessage({ scenario }) {
  const { sim } = useBundle()
  const captionId = `phone-caption-${scenario.id}`
  return (
    <figure className={`phone phone--${scenario.kind}`} aria-labelledby={captionId}>
      <figcaption id={captionId} className="phone__label">
        <strong>{sim.practiceLabel}</strong>
        <span>{sim.practiceNote}</span>
      </figcaption>
      <div className="phone__screen">
        <p className="phone__channel">{scenario.channel}</p>
        <p className="phone__sender">{sim.from} {scenario.sender}</p>
        <blockquote className="phone__bubble">
          <p>{scenario.message}</p>
          {scenario.action && (
            <p className="phone__action">
              <span className="visually-hidden">{sim.fakeButtonNote}: </span>
              <span aria-hidden="true">[ {scenario.action} ]</span>
              <span className="visually-hidden">{scenario.action}</span>
            </p>
          )}
        </blockquote>
      </div>
    </figure>
  )
}

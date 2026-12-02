import { useBundle } from '../context/LanguageContext'

export default function SimulatorProgress({ current, completed, total }) {
  const { sim } = useBundle()
  const percent = Math.round((completed / total) * 100)
  return (
    <div className="sim-progress">
      <div className="sim-progress__text">
        <strong>{sim.progressOf(current, total)}</strong>
        <span>{sim.completed(completed, total)}</span>
      </div>
      <div
        className="sim-progress__track"
        role="progressbar"
        aria-label={sim.progressAria}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={completed}
        aria-valuetext={sim.completed(completed, total)}
      >
        <div className="sim-progress__fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}

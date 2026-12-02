import { Link } from 'react-router-dom'
import { useBundle } from '../context/LanguageContext'

export default function ActionCard({ icon, title, description, path, variant = 'primary', badge }) {
  const { ui } = useBundle()
  return (
    <Link to={path} className={`action-card action-card--${variant}`}>
      <span className="action-card__icon" aria-hidden="true">{icon}</span>
      {badge && <span className="badge badge--danger">{badge}</span>}
      <span className="action-card__title">{title}</span>
      <span className="action-card__desc">{description}</span>
      <span className="action-card__cta">{ui.common.open}</span>
    </Link>
  )
}

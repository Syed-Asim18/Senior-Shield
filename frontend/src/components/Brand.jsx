import { Link } from 'react-router-dom'
import { useBundle } from '../context/LanguageContext'

export default function Brand({ light = false }) {
  const { brand } = useBundle()
  return (
    <Link to="/" className={`brand${light ? ' brand--light' : ''}`} aria-label={`${brand.name} – ${brand.tagline}`}>
      <span className="brand__icon" aria-hidden="true">{brand.icon}</span>
      <span className="brand__text">
        <span className="brand__name">{brand.name}</span>
        <span className="brand__tagline">{brand.tagline}</span>
      </span>
    </Link>
  )
}

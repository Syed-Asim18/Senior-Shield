import { NavLink } from 'react-router-dom'
import { useBundle } from '../context/LanguageContext'

// Lets a person switch between the Message Scanner and the Link Scanner from either page.
export default function ScannerTabs() {
  const { ui } = useBundle()
  const t = ui.verifier.scannerTabs
  return (
    <nav className="scanner-tabs" aria-label={`${t.message} / ${t.link}`}>
      <NavLink to="/check-message" className="scanner-tabs__tab"><span aria-hidden="true">🔍</span> {t.message}</NavLink>
      <NavLink to="/link-scanner" className="scanner-tabs__tab"><span aria-hidden="true">🔗</span> {t.link}</NavLink>
    </nav>
  )
}

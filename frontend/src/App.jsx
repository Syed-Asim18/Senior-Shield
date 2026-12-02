import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import EmergencyPage from './pages/EmergencyPage'
import MessageVerifierPage from './pages/MessageVerifierPage'
import LinkScannerPage from './pages/LinkScannerPage'
import LearnPage from './pages/LearnPage'
import SimulatorPage from './pages/SimulatorPage'
import HelpPage from './pages/HelpPage'
import ToolkitPage from './pages/ToolkitPage'
import SafetyCardsPage from './pages/SafetyCardsPage'
import NotFoundPage from './pages/NotFoundPage'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="emergency" element={<EmergencyPage />} />
        <Route path="check-message" element={<MessageVerifierPage />} />
        <Route path="link-scanner" element={<LinkScannerPage />} />
        <Route path="learn" element={<LearnPage />} />
        <Route path="simulator" element={<SimulatorPage />} />
        <Route path="report" element={<ToolkitPage />} />
        <Route path="safety-cards" element={<SafetyCardsPage />} />
        <Route path="help" element={<HelpPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

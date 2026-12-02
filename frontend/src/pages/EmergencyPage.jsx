import { useState } from 'react'
import EmergencyHeader from '../components/EmergencyHeader'
import DontPanicCard from '../components/DontPanicCard'
import ScamTypeSelector from '../components/ScamTypeSelector'
import ScamGuidancePanel from '../components/ScamGuidancePanel'
import EmergencyActionFlow from '../components/EmergencyActionFlow'
import EvidenceChecklist from '../components/EvidenceChecklist'
import OfficialHelpCard from '../components/OfficialHelpCard'
import { useBundle } from '../context/LanguageContext'

export default function EmergencyPage() {
  const { emergency } = useBundle()
  const [selectedId, setSelectedId] = useState(null)
  const selected = emergency.scamTypes.find((scam) => scam.id === selectedId)

  return (
    <>
      <EmergencyHeader />
      <DontPanicCard />
      <ScamTypeSelector selectedId={selectedId} onSelect={setSelectedId} />
      {selected && <ScamGuidancePanel scam={selected} />}
      <EmergencyActionFlow />
      <EvidenceChecklist />
      <OfficialHelpCard />
    </>
  )
}

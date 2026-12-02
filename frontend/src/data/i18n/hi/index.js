// Hindi overrides. Each file supplies only the text that differs from English.
import { HI_UI } from './ui.js'
import { HI_EMERGENCY } from './emergency.js'
import { HI_VERIFIER } from './verifier.js'
import { HI_EDUCATION } from './education.js'
import { HI_SCENARIOS } from './scenarios.js'
import { HI_TOOLKIT_ITEMS, HI_TOOLKIT_CATEGORIES } from './toolkit.js'
import { HI_SAFETY_CARDS } from './safetyCards.js'
import { HI_TOOLKIT_UI } from './toolkitUi.js'
import { HI_HYBRID_UI, HI_HYBRID_INDICATORS, HI_HYBRID_ADVICE, HI_NAV_LABELS, HI_ACTION_CARDS } from './hybrid.js'

const BASE_HI = {
  ...HI_UI, ...HI_EMERGENCY, ...HI_VERIFIER, ...HI_EDUCATION, ...HI_SCENARIOS,
  uiToolkit: HI_TOOLKIT_UI,
  toolkitItems: HI_TOOLKIT_ITEMS,
  toolkitCategories: HI_TOOLKIT_CATEGORIES,
  safetyCards: HI_SAFETY_CARDS,
}

// The hybrid scanner text is merged on top without touching the existing Hindi files.
export const HI = {
  ...BASE_HI,
  uiHybrid: HI_HYBRID_UI,
  indicators: { ...BASE_HI.indicators, ...HI_HYBRID_INDICATORS },
  indicatorAdvice: { ...BASE_HI.indicatorAdvice, ...HI_HYBRID_ADVICE },
  navLabels: { ...BASE_HI.navLabels, ...HI_NAV_LABELS },
  actionCards: { ...BASE_HI.actionCards, ...HI_ACTION_CARDS },
}

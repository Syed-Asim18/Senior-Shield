// Builds the full set of screen text and lesson content for each language.
//
// English comes from the data files in src/data. Another language only supplies what is
// different (see ./hi). Anything it leaves out falls back to English, so a half-finished
// translation never shows a blank. To add a language later (for example Kannada "kn"):
//   1. create src/data/i18n/kn/... with the same shapes as ./hi
//   2. add it to LANGUAGES and OVERRIDES below.
import { BRAND, NAV_ITEMS, SECONDARY_NAV_ITEMS } from '../navigation.js'
import { ACTION_CARDS } from '../actionCards.js'
import { CYBERCRIME_HELPLINE } from '../helpline.js'
import { SAFETY_REMINDERS } from '../safetyReminders.js'
import { SCAM_TYPES, EMERGENCY_STEPS, QUICK_RULES, EVIDENCE_ITEMS } from '../emergencyGuidance.js'
import { RISK_LEVELS } from '../riskLevels.js'
import { SCAM_RULES, SUSPICIOUS_URL_RULE, COMBINATIONS } from '../scamPatterns.js'
import { EXTRA_RULES, EXTRA_COMBINATIONS, EXTRA_ADVICE } from '../scamPatternsExtra.js'
import { LEVEL_ADVICE, INDICATOR_ADVICE, DO_NOT_LIST } from '../verifierAdvice.js'
import { EXAMPLE_MESSAGES } from '../exampleMessages.js'
import { EDUCATION_TOPICS, TOPIC_CATEGORIES, GOLDEN_RULES } from '../educationTopics.js'
import { EDU_TEXT } from '../educationText.js'
import { SCAM_SCENARIOS } from '../scamScenarios.js'
import { SIM_TEXT } from '../simulatorText.js'
import { ITEM_LIB, CATEGORIES } from '../toolkitData.js'
import { SAFETY_CARDS, EMERGENCY_LINKS } from '../safetyCards.js'
import { OFFICIAL_LINKS } from '../officialResources.js'
import { TOOLKIT_UI_EN } from '../toolkitText.js'
import { UI_EN } from './en.js'
import { HYBRID_UI_EN } from '../hybridText.js'
import { HI } from './hi/index.js'

export const DEFAULT_LANGUAGE = 'en'
// `label` is always written in that language, so people can find it whatever the page language is.
export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिंदी' },
]
const OVERRIDES = { hi: HI }

// Objects are merged key by key; lists and text are replaced.
function merge(base, extra) {
  if (extra === undefined) return base
  if (base && extra && typeof base === 'object' && typeof extra === 'object' && !Array.isArray(base) && !Array.isArray(extra)) {
    const out = { ...base }
    for (const key of Object.keys(extra)) out[key] = merge(base[key], extra[key])
    return out
  }
  return extra
}
const byId = (items, extra = {}, key = 'id') => items.map((item) => (extra[item[key]] ? merge(item, extra[item[key]]) : item))

function localizeTopic(topic, o) {
  if (!o) return topic
  const { quiz, keywords, ...rest } = o
  const merged = merge(topic, rest)
  return {
    ...merged,
    keywords: [...topic.keywords, ...(keywords ?? [])], // search works in both languages
    quiz: quiz
      ? {
          ...topic.quiz,
          question: quiz.question ?? topic.quiz.question,
          correctFeedback: quiz.correctFeedback ?? topic.quiz.correctFeedback,
          incorrectFeedback: quiz.incorrectFeedback ?? topic.quiz.incorrectFeedback,
          options: topic.quiz.options.map((opt) => ({ ...opt, text: quiz.options?.[opt.id] ?? opt.text })),
        }
      : topic.quiz,
  }
}

function localizeScenario(scenario, o, unsureText) {
  const { choices: choiceText, ...rest } = o ?? {}
  const merged = merge(scenario, rest)
  return {
    ...merged,
    choices: scenario.choices.map((c) => {
      if (c.id === 'unsure') return { ...c, text: unsureText }
      const t = choiceText?.[c.id]
      return t ? { ...c, text: t[0], ...(c.whyRisky && { whyRisky: t[1] ?? c.whyRisky }) } : c
    }),
  }
}

function build(lang) {
  const o = OVERRIDES[lang] ?? {}
  const sim = merge(SIM_TEXT, o.sim)
  const indicatorBase = {}
  for (const r of [...SCAM_RULES, ...EXTRA_RULES, SUSPICIOUS_URL_RULE]) indicatorBase[r.id] = { title: r.title, explanation: r.explanation }
  for (const c of [...COMBINATIONS, ...EXTRA_COMBINATIONS]) indicatorBase[c.id] = { title: c.title, explanation: c.explanation }
  const labelMap = o.navLabels ?? {}
  const withLabel = (item) => ({ ...item, label: labelMap[item.path] ?? item.label })

  return {
    lang,
    ui: merge(merge(merge(merge(merge(UI_EN, TOOLKIT_UI_EN), HYBRID_UI_EN), o.ui), o.uiToolkit), o.uiHybrid),
    edu: merge(EDU_TEXT, o.edu),
    sim,
    brand: merge(BRAND, o.brand),
    nav: { items: NAV_ITEMS.map(withLabel), secondary: SECONDARY_NAV_ITEMS.map(withLabel) },
    actionCards: byId(ACTION_CARDS, o.actionCards),
    helpline: merge(CYBERCRIME_HELPLINE, o.helpline),
    reminders: SAFETY_REMINDERS.map((r) => ({ ...r, text: o.reminders?.[r.id] ?? r.text })),
    emergency: {
      scamTypes: byId(SCAM_TYPES, o.scamTypes),
      steps: EMERGENCY_STEPS.map((s) => ({ ...s, text: o.steps?.[s.id] ?? s.text })),
      quickRules: byId(QUICK_RULES, o.quickRules),
      evidenceItems: o.evidenceItems ?? EVIDENCE_ITEMS,
    },
    verifier: {
      levels: byId(RISK_LEVELS, o.levels),
      indicators: merge(indicatorBase, o.indicators),
      levelAdvice: merge(LEVEL_ADVICE, o.levelAdvice),
      indicatorAdvice: merge({ ...INDICATOR_ADVICE, ...EXTRA_ADVICE }, o.indicatorAdvice),
      doNot: o.doNot ?? DO_NOT_LIST,
      urlReasons: o.urlReasons ?? {},
      examples: byId(EXAMPLE_MESSAGES, o.examples),
    },
    learn: {
      topics: EDUCATION_TOPICS.map((t) => localizeTopic(t, o.topics?.[t.id])),
      rules: byId(GOLDEN_RULES, o.goldenRules),
      categories: TOPIC_CATEGORIES.map((c) => ({ ...c, label: o.categories?.[c.id] ?? c.label })),
    },
    toolkit: {
      items: Object.fromEntries(Object.entries(ITEM_LIB).map(([id, item]) => [id, merge(item, o.toolkitItems?.[id])])),
      categories: byId(CATEGORIES, o.toolkitCategories),
      links: OFFICIAL_LINKS,
    },
    cards: byId(SAFETY_CARDS, o.safetyCards),
    emergencyLinks: EMERGENCY_LINKS,
    scenarios: SCAM_SCENARIOS.map((s) => localizeScenario(s, o.scenarios?.[s.id], sim.unsureText)),
  }
}

const cache = {}
export function getBundle(lang) {
  const code = LANGUAGES.some((l) => l.code === lang) ? lang : DEFAULT_LANGUAGE
  if (!cache[code]) cache[code] = build(code)
  return cache[code]
}

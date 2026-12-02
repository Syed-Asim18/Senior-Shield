// Single source of truth for site navigation (English). Hindi labels are in data/i18n/hi/ui.js.
export const NAV_ITEMS = [
  { label: 'Home', path: '/' },
  { label: 'Emergency Help', path: '/emergency' },
  { label: 'Check a Message', path: '/check-message' },
  { label: 'Check a Link', path: '/link-scanner' },
  { label: 'Learn', path: '/learn' },
  { label: 'Help & Helplines', path: '/help' },
]

// Extra links shown in the mobile menu and the footer (the desktop bar is already full).
export const SECONDARY_NAV_ITEMS = [
  { label: 'Complaint Toolkit', path: '/report' },
  { label: 'Scam Safety Cards', path: '/safety-cards' },
  { label: 'Scam Simulator', path: '/simulator' },
]

export const BRAND = {
  name: 'SeniorShield',
  icon: '🛡️',
  tagline: 'Cyber Safety Made Simple',
}

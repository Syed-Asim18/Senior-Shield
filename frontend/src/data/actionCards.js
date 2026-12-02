// The three main entry points on the homepage. Each links to a future module.
export const ACTION_CARDS = [
  {
    id: 'emergency',
    icon: '🚨',
    title: "I Think I've Been Scammed",
    description: 'Get immediate guidance on what to do next.',
    path: '/emergency',
    variant: 'danger',
    badge: '⚠️ Urgent',
  },
  {
    id: 'check',
    icon: '🔍',
    title: 'Check a Message',
    description: 'Paste a suspicious SMS, WhatsApp message or email and check for warning signs.',
    path: '/check-message',
    variant: 'primary',
  },
  {
    id: 'link',
    icon: '🔗',
    title: 'Check a Link',
    description: 'Paste a suspicious link or short link and see if it looks like a fake website. We never open it.',
    path: '/link-scanner',
    variant: 'primary',
  },
  {
    id: 'learn',
    icon: '🛡️',
    title: 'Learn to Stay Safe',
    description: 'Learn about OTP, UPI, banking, KYC and common online scams.',
    path: '/learn',
    variant: 'safe',
  },
]

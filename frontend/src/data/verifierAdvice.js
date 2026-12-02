// Advice shown after a message is checked. Written in plain language on purpose.

export const LEVEL_ADVICE = {
  low: [
    'Still verify unexpected requests independently.',
    'Never share your OTP, UPI PIN, CVV or passwords with anyone.',
  ],
  careful: [
    'Pause before you reply, click or pay.',
    'If the message is about your bank or an order, check in the official app or website instead of using a link in the message.',
    'Ask a family member or friend you trust if you are unsure.',
  ],
  suspicious: [
    'Do not send money or private details until you have checked.',
    'Do not click links in this message.',
    'Verify the sender independently, using contact details you find yourself.',
    'Ask a family member or friend you trust.',
  ],
  high: [
    'Do not send money.',
    'Do not click suspicious links.',
    'Do not share OTP, UPI PIN, CVV or passwords.',
    'Verify the sender independently.',
    'If money was already lost, use the Emergency Help section.',
  ],
  'very-high': [
    'Do not send money.',
    'Do not click suspicious links.',
    'Do not share OTP, UPI PIN, CVV or passwords.',
    'Verify the sender independently.',
    'If money was already lost, use the Emergency Help section.',
  ],
}

// Extra advice added when a particular warning sign is found.
export const INDICATOR_ADVICE = {
  'bank-impersonation': 'Contact your bank using its official app, website or a number you find yourself, not one from this message.',
  'gov-impersonation': 'Genuine officials do not usually ask you to pay by message to avoid arrest. Contact the department yourself using details you find independently.',
  'remote-access': 'Do not install the app or share your screen. If you already did, uninstall it and contact your bank.',
  'delivery-scam': 'Check the courier or shopping app directly, not through this message.',
  'job-fee': 'Check the employer through contact details you find yourself before paying anything.',
  'guaranteed-returns': 'Before investing, speak to someone you trust and verify the company independently.',
  'refund-scam': 'Check refunds only inside the original shopping or payment app.',
  prize: 'If you did not enter a contest, ignore prize messages.',
}

export const DO_NOT_LIST = [
  'Send money because you are being pressured.',
  'Share your OTP.',
  'Share your UPI PIN.',
  'Share your password or CVV.',
  'Install an app because an unknown caller tells you to.',
  'Click suspicious links just to “check” them.',
  'Continue the conversation because the sender claims to be from a bank or government department.',
]

// "Do NOT" card and the emergency button appear from this score upwards (Suspicious and above).
export const WARNING_THRESHOLD = 41

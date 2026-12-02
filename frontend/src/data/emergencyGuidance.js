// Content for the Emergency Help page (Module 2).
// To add a new scam type, add one object to SCAM_TYPES. No component changes are needed.
//
// Each scam type can contain:
//   id, icon, title, description  – shown on the selection card
//   intro            – optional short explanation (string)
//   warningSigns     – optional list of warning signs
//   note             – optional highlighted message { title, text }
//   immediateActions – "What to do now" steps
//   doNot            – things to avoid
//   evidence         – details to keep
//   relatedModule    – optional { label, path } button to another SeniorShield page

export const SCAM_TYPES = [
  {
    id: 'money-deducted',
    icon: '💰',
    title: 'Money was deducted',
    description: 'Money has already left my bank account or payment app.',
    immediateActions: [
      'Stop communicating with the suspected scammer.',
      'Do not send any more money.',
      'Contact your bank or payment provider through an official channel.',
      'Report the cyber or financial fraud through the appropriate official channel.',
      'Save transaction IDs, screenshots and messages.',
    ],
    doNot: [
      'Send more money to “recover” the lost money.',
      'Trust anyone who promises guaranteed recovery.',
      'Share your OTP, PIN or passwords.',
      'Delete any messages, screenshots or call records.',
    ],
    evidence: ['Transaction ID or reference number', 'Screenshots of the payment', 'Date and time', 'Phone number or account details of the receiver', 'Messages from the scammer'],
  },
  {
    id: 'bank-impersonation',
    icon: '🏦',
    title: 'Someone claimed to be from my bank',
    description: 'Someone called or messaged saying they were from my bank.',
    immediateActions: [
      'End the call or stop replying to the messages.',
      'Do not call back on a number given by the suspicious caller.',
      'Contact your bank using its official app, website or the number on the back of your card.',
      'If money or sensitive information was involved, report it promptly.',
      'Keep the caller’s number and the messages.',
    ],
    doNot: [
      'Share your OTP.',
      'Share your UPI PIN.',
      'Share your CVV or passwords.',
      'Install an app because a caller tells you to.',
      'Allow anyone to take remote access of your phone or computer.',
    ],
    evidence: ['The caller’s phone number', 'Call time and date', 'Messages or links they sent', 'Name of the bank they claimed to be from'],
  },
  {
    id: 'otp-pin-password',
    icon: '🔐',
    title: 'Someone asked for my OTP, PIN or password',
    description: 'Someone asked me to share sensitive information.',
    note: {
      title: 'Good to know',
      text: 'Entering an OTP yourself on a genuine service that you started is different from telling your OTP to another person.',
    },
    immediateActions: [
      'Stop the conversation.',
      'Do not reveal the OTP, PIN or password.',
      'If you already shared it, contact the bank or service through an official channel.',
      'If needed, secure the affected account straight away.',
      'Keep the messages and call details.',
    ],
    doNot: [
      'Tell your OTP, PIN or password to anyone who contacts you.',
      'Trust a caller just because they know your name or account details.',
      'Reply to messages asking for sensitive details.',
    ],
    evidence: ['Phone number of the person who asked', 'Messages or call details', 'Which account or service was involved'],
  },
  {
    id: 'upi-payment',
    icon: '📱',
    title: 'UPI or payment scam',
    description: 'I was tricked into making or approving a payment.',
    intro: 'Be careful with unexpected payment requests. A UPI PIN is used to approve payments. Never share your UPI PIN with another person.',
    immediateActions: [
      'If the payment has not happened yet, stop it.',
      'If money was sent, contact your bank or payment provider promptly.',
      'Save the transaction or reference number.',
      'Report the incident through the appropriate official channel.',
    ],
    doNot: [
      'Approve a payment request you did not expect or do not understand.',
      'Share your UPI PIN with anyone.',
      'Send more money to fix the problem.',
    ],
    evidence: ['Transaction ID', 'UPI reference number', 'Screenshot of the payment request', 'Name or UPI ID shown for the receiver'],
  },
  {
    id: 'delivery-refund',
    icon: '📦',
    title: 'Fake delivery or refund',
    description: 'Someone contacted me about a parcel, refund or delivery fee.',
    intro: 'Scammers may say a parcel is stuck, a refund is waiting, or a small fee must be paid.',
    warningSigns: [
      'A delivery you were not expecting',
      'Urgent request for payment',
      'A suspicious link',
      'A request for card or bank details',
      'A request to install an app',
    ],
    immediateActions: [
      'Do not click the link in the message.',
      'Check directly in the delivery company’s official app or website, not through a link in the message.',
      'Do not pay the fee or share card or bank details.',
      'If you already paid or shared details, contact your bank or payment provider.',
      'If money was lost, report it through the appropriate official channel.',
    ],
    doNot: [
      'Click links or open files from the message.',
      'Pay a “small fee” to release a parcel or refund.',
      'Install an app they ask you to install.',
    ],
    evidence: ['Screenshot of the message', 'The link (do not open it)', 'Sender’s phone number', 'Payment details, if you paid'],
  },
  {
    id: 'lottery-prize',
    icon: '🎁',
    title: 'Lottery or prize scam',
    description: 'I was told that I won money or a prize.',
    intro: 'If you did not enter a contest, an unexpected prize message deserves strong suspicion.',
    warningSigns: [
      'An unexpected prize',
      'A processing fee',
      'A registration fee',
      'A tax or payment demand',
      'A request for banking information',
      'Urgency',
    ],
    note: {
      title: 'Rule to remember',
      text: 'Never pay money just because someone says you must pay to receive a prize.',
    },
    immediateActions: [
      'Stop replying to the sender.',
      'Do not pay any fee or tax.',
      'Do not share bank or card details.',
      'If you already paid or shared details, contact your bank or payment provider.',
      'Report it through the appropriate official channel if money was lost.',
    ],
    doNot: [
      'Pay fees, taxes or “processing charges” to get a prize.',
      'Share bank, card or identity details.',
      'Keep talking to the sender.',
    ],
    evidence: ['Messages or call details', 'Sender’s number or email', 'Payment receipts, if you paid'],
  },
  {
    id: 'job-investment',
    icon: '💼',
    title: 'Job or investment scam',
    description: 'I was asked to pay money for a job or investment.',
    intro: 'Verify the company or service independently before sending any money.',
    warningSigns: [
      'Guaranteed returns',
      'Guaranteed employment',
      'An upfront registration fee',
      'Pressure to invest immediately',
      'A request to transfer money to a personal account',
      'A “limited-time” opportunity',
    ],
    immediateActions: [
      'Stop sending money.',
      'Stop talking to the person or group that asked for it.',
      'Find the company’s official contact details yourself and verify the offer.',
      'If you already paid, contact your bank or payment provider.',
      'Report it through the appropriate official channel if money was lost.',
    ],
    doNot: [
      'Pay a fee to get a job.',
      'Invest because someone promises guaranteed returns.',
      'Send money to a personal account.',
      'Rush because the offer is “limited time”.',
    ],
    evidence: ['Offer letter, messages or group chats', 'Names, numbers and account details they gave', 'Payment receipts and transaction IDs'],
  },
  {
    id: 'phone-call',
    icon: '📞',
    title: 'Suspicious phone call',
    description: 'I received a suspicious or threatening call.',
    immediateActions: [
      'End the call if the person is pressuring you.',
      'Do not share sensitive information.',
      'Find the organisation’s official contact details yourself.',
      'Verify the claim with the organisation.',
      'Note down the caller’s number if it looks suspicious.',
    ],
    doNot: [
      'Share OTP, PIN, passwords or card details.',
      'Install an app because the caller asks you to.',
      'Argue with or confront the caller.',
      'Send money out of fear.',
    ],
    evidence: ['Caller’s phone number', 'Date and time of the call', 'What the caller claimed or demanded'],
  },
  {
    id: 'whatsapp-sms',
    icon: '💬',
    title: 'WhatsApp or SMS scam',
    description: 'I received a suspicious message.',
    immediateActions: [
      'Do not click suspicious links.',
      'Do not reply with sensitive information.',
      'Do not send money.',
      'Keep screenshots of the message.',
      'Verify the sender independently.',
    ],
    doNot: [
      'Open links or files in the message.',
      'Share OTP, PIN or bank details.',
      'Forward the message to others without a warning.',
    ],
    evidence: ['Screenshots of the message', 'Sender’s phone number', 'The link (do not open it)', 'Date and time'],
    relatedModule: { label: 'Check This Message', path: '/check-message' },
  },
  {
    id: 'not-sure',
    icon: '❓',
    title: 'I’m not sure',
    description: 'I don’t know what kind of scam this is.',
    intro: 'That’s okay. Not knowing exactly what happened is common. Start by doing these things:',
    immediateActions: [
      'Stop interacting with the suspicious person or message.',
      'Don’t send more money.',
      'Don’t share OTP, PIN or passwords.',
      'Save the evidence.',
      'Contact the relevant organisation using an independently verified official channel.',
      'If money was lost or a cybercrime occurred, use the appropriate official reporting channel.',
    ],
    doNot: [
      'Send more money.',
      'Share OTP, PIN or passwords.',
      'Delete messages or call records.',
    ],
    evidence: ['Screenshots', 'Phone numbers', 'Any payment details', 'Date and time'],
    relatedModule: { label: 'Check a Message', path: '/check-message' },
  },
]

// The six steps shown in the "Do These Things Now" flow.
export const EMERGENCY_STEPS = [
  { id: 'stop-contact', icon: '🛑', text: 'Stop interacting with the scammer' },
  { id: 'stop-pay', icon: '💳', text: 'Stop further payments' },
  { id: 'save', icon: '📸', text: 'Save screenshots and evidence' },
  { id: 'bank', icon: '🏦', text: 'Contact your bank or payment provider if money was involved' },
  { id: 'report', icon: '📞', text: 'Use the official cybercrime reporting or help channel' },
  { id: 'reference', icon: '📝', text: 'Save your complaint or reference number' },
]

// The three quick rules in the "Don't Panic" card.
export const QUICK_RULES = [
  { id: 'stop', icon: '🛑', title: 'Stop', text: 'Do not send more money or information.' },
  { id: 'save', icon: '📸', title: 'Save', text: 'Keep screenshots, messages, phone numbers and transaction details.' },
  { id: 'report', icon: '📞', title: 'Report', text: 'Use the appropriate official channel as soon as possible.' },
]

// Items for the "Keep These Details" checklist.
export const EVIDENCE_ITEMS = [
  'Screenshots',
  'Phone number',
  'WhatsApp or SMS messages',
  'Email',
  'Suspicious link',
  'Transaction ID',
  'UPI reference number',
  'Date and time',
  'Bank or payment details',
  'Complaint acknowledgement or reference number',
]

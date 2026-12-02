// Warning-sign rules for the Message Verifier. All matching is done locally in the browser.
// To add or tune a rule, edit this file only. The analyzer in src/utils/messageAnalyzer.js reads it.
//
// Rule fields
//   id, title, weight, explanation  – what the person sees
//   patterns          – the rule fires if ANY pattern matches
//   custom            – optional name of an extra check in messageAnalyzer.js (also counts as a match)
//   all               – optional list of pattern lists; EVERY list needs at least one match too
//   requiresAny       – only counts if one of these other rules also fired (used for "pretending to be" rules)
//   useRequestText    – match against the text with "never share your OTP"-style advice removed
//   group             – rules in one group share a cap (see GROUP_CAPS) so they are not added up endlessly

export const CUR = String.raw`(?:₹|rs\.?|inr)\s*`
export const AMT = String.raw`\d[\d,]*(?:\.\d+)?`
const rx = (source) => new RegExp(source, 'i')

const GIVE = String.raw`(?:tell|share|give|send|provide|read|forward|reveal|confirm|say|dictate|disclose)`
const ENTER = String.raw`(?:tell|share|give|send|provide|enter|type|input|key in|confirm|reveal|dictate|submit|fill|update|verify)`
const OTP_TERMS = String.raw`(?:otp|o\.t\.p|one[- ]?time[- ]?(?:password|pin|code)|verification code|security code|authentication code|code (?:that |which )?you(?:'ve|\s+have|\s+just|\s+had)?\s+(?:received|got|get))`
const CARD_TERMS = String.raw`(?:cvv2?|cvc|card number|card no\.?|card details|debit card|credit card|atm card|expiry date|card expiry|password|passcode|net ?banking|internet banking|login (?:id|details|credentials)|credentials|mpin|account number|bank details|bank account details)`
const FEE_WORDS = String.raw`(?:registration|processing|customs|release|activation|verification|clearance|handling|joining|training|insurance|admission)\s+(?:fee|fees|charges?|deposit)`

// A group's total can never go above its cap.
// Telling someone your OTP or UPI PIN is the most damaging mistake, so those two start at 45 ("Suspicious" on their own).
export const GROUP_CAPS = { secrets: 50, links: 25 }

export const SCAM_RULES = [
  {
    id: 'otp-request', group: 'secrets', weight: 45, useRequestText: true,
    title: 'Asks for your OTP',
    explanation: 'The sender is asking for a one-time password (OTP). You should never tell your OTP to another person.',
    patterns: [
      rx(String.raw`\b${GIVE}\b[^.!?\n]{0,40}?\b${OTP_TERMS}`),
      rx(String.raw`\b(?:otp|verification code|code)\b[^.!?\n]{0,30}\b(?:needed|required|necessary)\b[^.!?\n]{0,25}\b(?:verify|verification|confirm|unblock|activate)`),
    ],
  },
  {
    id: 'upi-pin-request', group: 'secrets', weight: 45, useRequestText: true,
    title: 'Asks for your UPI PIN or ATM PIN',
    explanation: 'The sender is asking you to tell or enter a PIN. Your PIN is your private secret. Never give it to another person.',
    patterns: [rx(String.raw`\b${ENTER}\b[^.!?\n]{0,40}?\b(?:(?:upi|atm|debit card|card|m)[- ]?)?pin\b(?!\s*code)`)],
  },
  {
    id: 'card-credentials-request', group: 'secrets', weight: 30, useRequestText: true,
    title: 'Asks for card details or a password',
    explanation: 'The sender wants card numbers, a CVV, a password or similar private details. Keep these secret.',
    patterns: [rx(String.raw`\b${ENTER}\b[^.!?\n]{0,40}?\b${CARD_TERMS}`)],
  },
  {
    id: 'receive-money-pin', weight: 35, useRequestText: true,
    title: 'Asks for a PIN to “receive” money',
    explanation: 'You do not need to enter your PIN to receive money. Entering your PIN approves a payment from your account.',
    patterns: [
      rx(String.raw`\b(?:pin|password)\b[^.!?\n]{0,40}?\bto (?:receive|get|collect|accept|claim)\b[^.!?\n]{0,25}?(?:money|payment|amount|cash|prize|refund|reward|₹|rs\.?|inr)`),
      rx(String.raw`\bto (?:receive|get|collect|accept)\b[^.!?\n]{0,30}?\b(?:enter|type|share|tell|put|use)\b[^.!?\n]{0,25}?\b(?:upi |atm )?pin\b`),
    ],
  },
  {
    id: 'upfront-payment', weight: 25,
    title: 'Asks you to pay money first',
    explanation: 'The message asks you to pay a fee or amount before you get something. Scammers often use this to take money.',
    patterns: [
      rx(String.raw`\b${FEE_WORDS}\b`),
      rx(String.raw`\bsecurity deposit\b`),
      rx(String.raw`\badvance (?:payment|fee|amount)\b`),
      rx(String.raw`\bpay (?:first|in advance|upfront)\b`),
      rx(String.raw`\bpay\b[^.!?\n]{0,25}?${CUR}${AMT}[^.!?\n]{0,50}?\b(?:to (?:claim|receive|release|start|begin|activate|get|avoid|unlock|join|confirm|clear|continue)|immediately|urgently|first)\b`),
      rx(String.raw`\b(?:send|transfer)\b[^.!?\n]{0,20}?${CUR}${AMT}[^.!?\n]{0,40}?\b(?:to (?:claim|receive|release|start|activate|avoid|unlock|join|confirm)|immediately|urgently|first)\b`),
      rx(String.raw`\bpay\s+(?:the\s+(?:amount|money|fine)\s+)?(?:immediately|urgently)\b`),
    ],
  },
  {
    id: 'urgency', weight: 15,
    title: 'Creates urgency',
    explanation: 'The message pushes you to act very quickly. Scammers rush people so they have no time to think.',
    patterns: [rx(String.raw`\b(?:immediately|urgent(?:ly)?|act now|asap|right now|do (?:this|it) now|today only|last chance|final (?:notice|warning|reminder)|hurry|without delay|expires? (?:today|soon|tonight)|before (?:midnight|today ends)|within \d+\s*(?:minutes?|mins?|hours?|hrs?))\b`)],
  },
  {
    id: 'threat', weight: 20,
    title: 'Threatens you',
    explanation: 'The message warns of blocking, arrest or penalties if you do not act. Scammers use fear to pressure people.',
    patterns: [
      rx(String.raw`\b(?:will|shall|is going to|are going to|has been|have been|is being)\s+(?:be\s+)?(?:blocked|suspended|closed|deactivated|disconnected|terminated|frozen|cancelled|seized|blacklisted)\b`),
      rx(String.raw`\b(?:police case|legal action|arrest(?:ed)?|warrant|penalty|fine of|fir|jail|court notice|criminal case|money laundering)\b`),
      rx(String.raw`\billegal (?:transaction|activity)\b|\bto avoid (?:arrest|legal|penalty|action|blocking|suspension|closure)\b`),
    ],
  },
  {
    id: 'kyc-pretext', weight: 15,
    title: 'Mentions KYC or account verification',
    explanation: 'Scammers often pretend that your KYC or account needs urgent checking. Genuine KYC updates can be checked through your bank’s own app or branch.',
    patterns: [
      rx(String.raw`\bkyc\b`),
      rx(String.raw`\b(?:update|verify|complete|link|re-?verify)\s+(?:your\s+)?(?:pan|aadhaar|aadhar)\b`),
      rx(String.raw`\bverify your (?:account|identity|details)\b|\b(?:account|identity) verification\b|\bcomplete (?:the )?verification\b`),
    ],
  },
  {
    id: 'prize', weight: 20,
    title: 'Unexpected prize',
    explanation: 'The message says you won money or a prize that you did not expect.',
    patterns: [
      rx(String.raw`\byou (?:have |'ve )?(?:won|been selected)\b|\byou are (?:the )?(?:lucky )?winner\b`),
      rx(String.raw`\blottery\b|\blucky draw\b|\bprize\b`),
      rx(String.raw`\bclaim your (?:reward|prize|gift|cash|bonus)\b`),
      rx(String.raw`\bcongratulations\b[^.!?\n]{0,60}(?:won|winner|selected|lakh|₹|rs\.?)`),
    ],
  },
  {
    id: 'bank-impersonation', weight: 20,
    title: 'Claims to be from your bank',
    explanation: 'Bank-related words appear together with a request or pressure. Scammers often pretend to be from your bank.',
    requiresAny: ['otp-request', 'upi-pin-request', 'card-credentials-request', 'receive-money-pin', 'kyc-pretext', 'threat', 'upfront-payment', 'suspicious-url', 'remote-access'],
    patterns: [
      rx(String.raw`\b(?:sbi|state bank|hdfc|icici|axis bank|kotak|pnb|punjab national|canara|bank of baroda|union bank|idfc|yes bank|indusind)\b`),
      rx(String.raw`\byour (?:bank )?account\b`),
      rx(String.raw`\bbank (?:verification|officer|manager|executive|official|representative|department|staff)\b`),
      rx(String.raw`\bcustomer care\b|\baccount department\b`),
      rx(String.raw`\b(?:from|calling from|message from) (?:your |the )?bank\b`),
    ],
  },
  {
    id: 'gov-impersonation', weight: 20,
    title: 'Claims to be police or a government office',
    explanation: 'Words like police, court or tax office appear together with pressure or a request. Scammers often pretend to be officials.',
    requiresAny: ['threat', 'upfront-payment', 'otp-request', 'card-credentials-request', 'upi-pin-request', 'remote-access', 'urgency'],
    patterns: [rx(String.raw`\bpolice\b|\bcyber ?crime\b|\bincome tax\b|\bcustoms (?:officer|department|office|official)\b|\bcourt\b|\benforcement directorate\b|\bcbi\b|\bgovernment officer\b|\bgovt\.? officer\b|\bnarcotics\b|\btrai\b|\bsupreme court\b`)],
  },
  {
    id: 'remote-access', weight: 25,
    title: 'Asks you to install an app or share your screen',
    explanation: 'Remote-access apps let someone see and control your phone or computer, including your banking. Never allow this for someone you do not know.',
    patterns: [rx(String.raw`\banydesk\b|\bteamviewer\b|\bquick ?support\b|\brustdesk\b|\bremote (?:access|control|support)\b|\bscreen[- ]?shar\w*\b|\binstall (?:this|that|the) (?:app|application|apk)\b|\bdownload (?:this|the) (?:support |remote )?(?:app|application|apk)\b|\bdownload (?:a |the )?(?:support|remote)[a-z ]{0,15}(?:app|application)\b|\.apk\b`)],
  },
  {
    id: 'guaranteed-returns', weight: 20,
    title: 'Promises guaranteed returns',
    explanation: 'Genuine investments usually carry some risk, so a promise of guaranteed profit is a common warning sign.',
    patterns: [
      rx(String.raw`\bguaranteed[^.!?\n]{0,25}\b(?:returns?|profits?|income|gains?|payouts?)\b`),
      rx(String.raw`\bassured (?:returns?|profits?)\b|\brisk[- ]?free (?:investment|returns?|profit)\b|\bno risk\b|\b100\s?% (?:safe|guaranteed|secure)\b`),
    ],
  },
  {
    id: 'unrealistic-returns', weight: 20, custom: 'investmentMultiplier',
    title: 'Promises very large returns',
    explanation: 'The message promises to turn a small amount into a much larger one quickly. Real investments do not work like this.',
    patterns: [rx(String.raw`\bdouble (?:your|the) money\b|\bmoney (?:will )?(?:double|triple)\b|\b(?:100|200|300)\s?% (?:returns?|profit)\b|\b\d{2,3}\s?% (?:daily|weekly|per day|per week|every day)\b`)],
  },
  {
    id: 'job-fee', weight: 20,
    title: 'Job offer that asks for a fee',
    explanation: 'Genuine employers do not usually ask you to pay money to get a job.',
    patterns: [rx(String.raw`\bwork from home\b|\bjob\b|\bhiring\b|\bvacancy\b|\brecruit\w*\b|\bpart[- ]?time\b|\bdata entry\b|\bearn ${CUR}${AMT}\s*(?:daily|per day|a day|weekly|monthly|every day)`)],
    all: [[rx(String.raw`\b(?:registration|training|joining|onboarding|id card|kit)\s+(?:fee|fees|charges?|amount)\b|\bpay to (?:join|start|get)\b|\bsecurity deposit\b`)]],
  },
  {
    id: 'delivery-scam', weight: 15,
    title: 'Parcel problem or delivery fee',
    explanation: 'The message talks about a parcel problem or a small delivery fee. Scammers use fake parcel messages to collect payments or details.',
    patterns: [rx(String.raw`\b(?:parcel|courier|package|shipment|consignment|delivery|customs)\b`)],
    all: [[rx(String.raw`\b(?:held|stuck|failed|pending|returned|on hold|undelivered|incomplete|reschedule|redeliver\w*|pay|fee|charges?)\b`), rx(CUR + AMT)]],
  },
  {
    id: 'refund-scam', weight: 20,
    title: 'Refund that needs your details',
    explanation: 'The message says a refund is waiting but asks for details or a link first. Scammers use fake refunds to get card or bank details.',
    patterns: [
      rx(String.raw`\brefund (?:is )?(?:pending|failed|on hold|stuck|waiting|initiated)\b|\brefund verification\b`),
      rx(String.raw`\b(?:enter|submit|fill|share)\b[^.!?\n]{0,50}?\b(?:to|for) (?:receive|get|claim) (?:your |the )?refund\b|\bto receive (?:your |the )?refund\b`),
    ],
  },
  {
    id: 'link-prompt', group: 'links', weight: 10,
    title: 'Asks you to use a link',
    explanation: 'The message tells you to tap or open a link. Do not open links in messages you did not expect.',
    patterns: [rx(String.raw`\b(?:click|tap|open|visit|follow|use|using|via|through|on)\s+(?:on\s+)?(?:this|the|below|following|given|attached)\s+(?:link|url)\b|\bclick here\b|\blink below\b|\btap here\b`)],
  },
]

// Shown when links in the message look odd (see src/utils/urlAnalyzer.js).
export const SUSPICIOUS_URL_RULE = {
  id: 'suspicious-url', group: 'links', weight: 20,
  title: 'Suspicious-looking link',
  explanation: 'The message contains a link that looks unusual. Do not open it to check.',
}

// Extra points when several signs appear together. Each entry in `requires` is a list of
// ids; at least one id from EVERY list must have been detected.
export const COMBINATIONS = [
  { id: 'combo-kyc', bonus: 15, title: 'KYC pressure with a link', requires: [['kyc-pretext'], ['urgency', 'threat'], ['link-prompt', 'suspicious-url']],
    explanation: 'A KYC request, pressure to hurry and a link together is a very common scam pattern.' },
  { id: 'combo-prize-payment', bonus: 25, title: 'Prize that needs a payment', requires: [['prize'], ['upfront-payment']],
    explanation: 'Real prizes do not ask you to pay first. This combination is a classic scam pattern.' },
  { id: 'combo-bank-credentials', bonus: 20, title: 'Bank claim with a request for secrets', requires: [['bank-impersonation'], ['otp-request', 'upi-pin-request', 'card-credentials-request']],
    explanation: 'Someone using a bank’s name while asking for your OTP, PIN or card details is a major warning sign.' },
  { id: 'combo-investment', bonus: 25, title: 'Guaranteed profit with a huge return', requires: [['guaranteed-returns'], ['unrealistic-returns']],
    explanation: 'A guarantee together with a very large return is a common investment scam pattern.' },
  { id: 'combo-delivery', bonus: 10, title: 'Parcel problem with a payment and a link', requires: [['delivery-scam'], ['upfront-payment'], ['link-prompt', 'suspicious-url']],
    explanation: 'A parcel problem, a small payment and a link together is a common fake-delivery pattern.' },
  { id: 'combo-job', bonus: 20, title: 'Job offer that needs a payment', requires: [['job-fee'], ['upfront-payment']],
    explanation: 'Being asked to pay to get a job is a common job-scam pattern.' },
  { id: 'combo-gov', bonus: 15, title: 'Official claim with a threat and a demand', requires: [['gov-impersonation'], ['threat'], ['upfront-payment', 'otp-request', 'card-credentials-request', 'upi-pin-request']],
    explanation: 'A threat from someone claiming to be an official, together with a demand for money or secrets, is a common scam pattern.' },
  { id: 'combo-remote', bonus: 15, title: 'Remote access with a bank or official claim', requires: [['remote-access'], ['bank-impersonation', 'otp-request', 'upi-pin-request', 'card-credentials-request', 'gov-impersonation']],
    explanation: 'Being asked to install an app while someone claims to be a bank or official is a serious warning sign.' },
  { id: 'combo-refund', bonus: 10, title: 'Refund with a link or private details', requires: [['refund-scam'], ['link-prompt', 'suspicious-url', 'card-credentials-request', 'otp-request', 'upi-pin-request']],
    explanation: 'A refund that needs a link or private details is a common scam pattern.' },
]

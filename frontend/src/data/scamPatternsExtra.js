// ADDITIVE rules for scam types the original rule set did not cover well (found by running the
// original engine over tests/fixtures: digital arrest, fake scholarships, fake telecom offers,
// WhatsApp code takeover, QR "receive money" tricks, recovery agents, fake loans, fake shopping
// offers and "like videos and earn" task scams).
//
// The original rules in scamPatterns.js are untouched. These rules use the same shape and are
// merged in by messageAnalyzer.js. tests/rules.additive.test.js proves they only ever ADD
// indicators and never change or remove an original one.
//
// Matching is done on text lower-cased and with the Devanagari nukta removed, so Hindi
// patterns below are written without nukta dots (e.g. गिरफ्तार, not गिरफ़्तार).
const rx = (source) => new RegExp(source, 'i')
const SEND = String.raw`(?:send|forward|share|give|tell|read|reply)`
const FEE = String.raw`(?:fee|fees|charge|charges|deposit|advance|commission|processing|registration|pay\b|payment|शुल्क|फीस|फ्री|रुपये|पैसे)`

export const EXTRA_RULES = [
  {
    id: 'digital-arrest', weight: 40,
    title: '“Digital arrest” or safe-account pressure',
    explanation: 'No police, CBI or court can “digitally arrest” you or ask you to stay on a video call and move money to a “safe account”. This is a well-known scam.',
    patterns: [
      rx(String.raw`digital(?:ly)?[- ]arrest`),
      rx(String.raw`\b(?:safe|secure|verification|supervision|rbi)\s+account\b[^.!?\n]{0,60}\b(?:transfer|deposit|send|move|pay)`),
      rx(String.raw`\b(?:transfer|deposit|send|move|pay)\b[^.!?\n]{0,60}\b(?:safe|secure|supervision|rbi)\s+account`),
      rx(String.raw`\b(?:stay|remain|keep)\b[^.!?\n]{0,25}\b(?:on|connected)\b[^.!?\n]{0,25}\bcall\b[^.!?\n]{0,100}\b(?:do not|don't|dont|not)\s+(?:tell|inform|disconnect|share|cut)`),
      rx(String.raw`\b(?:do not|don't|dont|never)\s+(?:tell|inform)\s+(?:anyone|anybody|your family|family)\b[^.!?\n]{0,80}\b(?:arrest|warrant|case|investigation|police|cbi|customs|narcotics)\b`),
      rx(String.raw`\barrest warrant\b[^.!?\n]{0,80}\b(?:aadhaar|aadhar|sim|parcel|drugs|money laundering|pan)\b`),
      rx(String.raw`\b(?:aadhaar|aadhar|sim|parcel|courier)\b[^.!?\n]{0,80}\b(?:illegal|drugs|money laundering|narcotics|fake passports?)\b[^.!?\n]{0,80}\b(?:arrest|police|cbi|customs|ncb|cyber|officer)`),
      rx(String.raw`डिजिटल\s*अरेस्ट`),
      rx(String.raw`(?:गिरफ्तार(?:ी)?\s*वारंट|सेफ\s*अकाउंट)`),
    ],
  },
  {
    id: 'safe-account-demand', weight: 20,
    title: 'Order to move money to a “safe account” (Hindi message)',
    explanation: 'Nobody genuine asks you to move your money to a “safe” or “RBI” account. This is how people are cheated of their savings.',
    patterns: [
      rx(String.raw`(?:सेफ|सुरक्षित|आरबीआई|RBI)\s*अकाउंट[^।.!?\n]{0,60}(?:ट्रांसफर|जमा|भेज|डाल)`),
      rx(String.raw`(?:ट्रांसफर|जमा|भेज|डाल)[^।.!?\n]{0,60}(?:सेफ|सुरक्षित|आरबीआई|RBI)\s*अकाउंट`),
    ],
  },
  {
    id: 'fake-scholarship', weight: 25,
    title: 'Scholarship or government-aid offer that wants money, details or a click',
    explanation: 'Real scholarships are applied for on official government or university portals and never ask you to pay a fee or send Aadhaar and bank details through a message link.',
    patterns: [
      rx(String.raw`\b(?:scholarship|stipend|yojana\s+(?:amount|benefit))\b[^.!?\n]{0,90}\b(?:selected|approved|sanctioned|eligible|congratulations|credited|released|won|winner)\b`),
      rx(String.raw`\b(?:selected|approved|congratulations|eligible|won)\b[^.!?\n]{0,90}\b(?:scholarship|stipend)\b`),
      rx(String.raw`(?:छात्रवृत्ति|स्कॉलरशिप)[^.!?\n]{0,60}(?:चयन|स्वीकृत|मंजूर|बधाई|पात्र|जीत)`),
    ],
    all: [[rx(String.raw`\b(?:pay\b|fee|deposit|charges|aadhaar|aadhar|pan\b|bank (?:account )?details|account number|click|http|www\.|register|apply now)`), rx(String.raw`(?:फीस|शुल्क|आधार|बैंक|क्लिक|लिंक|रजिस्टर)`)]],
  },
  {
    id: 'fake-telecom-offer', weight: 25,
    title: 'Free recharge or mobile-network reward',
    explanation: 'Jio, Airtel, Vi and BSNL do not give free recharges or rewards through links in messages. These offers are used to steal details or install harmful apps.',
    patterns: [
      rx(String.raw`\b(?:jio|airtel|vodafone|vi|bsnl)\b[^.!?\n]{0,70}\b(?:free|cashback|bonus|reward|gift|offer|prize)\b`),
      rx(String.raw`\b(?:free|cashback|bonus|reward)\b[^.!?\n]{0,50}\b(?:recharge|data|talktime)\b`),
      rx(String.raw`(?:जियो|एयरटेल|वोडाफोन|बीएसएनएल)[^.!?\n]{0,60}(?:मुफ्त|मुफ़्त|फ्री|कैशबैक|इनाम|ऑफर)`),
    ],
    all: [
      [rx(String.raw`\b(?:recharge|data|sim|plan|talktime|gb|cashback)\b`), rx(String.raw`(?:रिचार्ज|डेटा|सिम|प्लान)`)],
      [rx(String.raw`\b(?:claim|click|link|http|www\.|hurry|today only|ends|limited|anniversary|lucky|winner|selected|expire|last chance)\b`), rx(String.raw`(?:क्लिक|लिंक|आज ही|जल्दी|विजेता|खत्म)`)],
    ],
  },
  {
    id: 'sim-block-scam', weight: 20,
    title: 'Threat to block your SIM or mobile number',
    explanation: 'Scammers say your SIM will be blocked unless you update KYC, recharge or call a number. Check only through your operator’s official app or shop.',
    patterns: [
      rx(String.raw`\b(?:sim|mobile number|number)\b[^.!?\n]{0,50}\b(?:will be|is going to be|shall be|has been)\s+(?:blocked|deactivated|disconnected|suspended|barred)\b`),
      rx(String.raw`(?:सिम|नंबर)[^.!?\n]{0,40}(?:बंद|ब्लॉक)\s*(?:हो|कर)`),
    ],
  },
  {
    id: 'whatsapp-takeover', weight: 35, useRequestText: true,
    title: 'Asks you to pass on a WhatsApp or verification code',
    explanation: 'The six-digit code WhatsApp sends is the key to your account. “I sent it to you by mistake” is the usual excuse. Never forward it.',
    patterns: [
      rx(String.raw`\b(?:sent|received|came)\b[^.!?\n]{0,50}\b(?:code|otp)\b[^.!?\n]{0,50}\b(?:by mistake|mistakenly|accidentally|wrong number)\b`),
      rx(String.raw`\b(?:by mistake|mistakenly|accidentally)\b[^.!?\n]{0,60}\b(?:code|otp)\b`),
      rx(String.raw`\b${SEND}\b[^.!?\n]{0,30}\b(?:whatsapp|(?:6|six)[- ]?digit)\s*(?:verification\s*)?code\b`),
      rx(String.raw`गलती से[^.!?\n]{0,50}(?:कोड|ओटीपी)`),
    ],
  },
  {
    id: 'qr-payment-scam', weight: 30,
    title: 'Asks you to scan a QR code to “receive” money',
    explanation: 'You never need to scan a QR code or enter a PIN to receive money. Scanning a QR code is how you PAY.',
    patterns: [
      rx(String.raw`\bscan\b[^.!?\n]{0,40}\bqr\b[^.!?\n]{0,90}\b(?:receive|get|accept|credit|refund|claim|collect|cashback)\b`),
      rx(String.raw`\bqr(?:\s*code)?\b[^.!?\n]{0,60}\bto\s+(?:receive|get|accept|collect|claim)\b[^.!?\n]{0,40}\b(?:money|payment|refund|cashback|amount)\b`),
      rx(String.raw`(?:क्यूआर|qr)[^.!?\n]{0,50}स्कैन[^.!?\n]{0,60}(?:पैसे|रकम|भुगतान|रिफंड)[^.!?\n]{0,20}(?:पाने|लेने|मिल)`),
    ],
  },
  {
    id: 'recovery-agent', weight: 30,
    title: 'Offers to recover your lost money for a fee',
    explanation: 'People who have been cheated are targeted again by fake “recovery agents” who take an advance fee. Genuine help is free: report on 1930 and cybercrime.gov.in.',
    patterns: [
      rx(String.raw`\b(?:recover|recovery|get back|retrieve|refund)\b[^.!?\n]{0,50}\b(?:lost|stolen|defrauded|scammed|cheated|fraud)\b[^.!?\n]{0,30}\b(?:money|amount|funds|savings)\b`),
      rx(String.raw`\b(?:recover|get back|retrieve)\b[^.!?\n]{0,30}\b(?:your|the)\s+(?:lost\s+|stolen\s+)?(?:money|funds|amount)\b`),
      rx(String.raw`(?:खोए|गंवाए|ठगी के)\s*(?:हुए\s*)?पैसे[^.!?\n]{0,30}(?:वापस|रिकवर)`),
    ],
    all: [[rx(String.raw`\b${FEE}`), rx(String.raw`(?:फीस|शुल्क|एडवांस)`)], [rx(String.raw`\b(?:cyber|recovery|team|agent|expert|cell|fraud|scam|lost|cheat|stolen|hacker)`), rx(String.raw`(?:साइबर|ठगी|धोखा|टीम)`)]],
  },
  {
    id: 'fake-loan', weight: 20,
    title: 'Instant loan with no checks, or a fee before the loan',
    explanation: 'Genuine lenders check your documents and take fees from the loan amount. “No documents” loans and advance fees are common scams.',
    patterns: [
      rx(String.raw`\b(?:instant|quick|pre-?approved|easy|fast)\s+(?:personal\s+)?loan\b[^.!?\n]{0,80}\b(?:without|no)\s+(?:documents?|cibil|kyc|collateral|credit check|income proof)\b`),
      rx(String.raw`\bloan\b[^.!?\n]{0,50}\b(?:approved|sanctioned)\b[^.!?\n]{0,90}\b(?:fee|processing|insurance|charges|deposit|advance)\b`),
      rx(String.raw`लोन[^.!?\n]{0,60}(?:बिना\s*(?:दस्तावेज|कागज|सिबिल)|प्रोसेसिंग\s*(?:फीस|शुल्क))`),
    ],
  },
  {
    id: 'fake-shopping-offer', weight: 20,
    title: 'Deep-discount offer on popular products',
    explanation: 'A 70–90% discount on phones, TVs or gold with “limited stock” is a common bait. Shop only inside the official app or website you typed yourself.',
    patterns: [
      rx(String.raw`\b(?:flat\s+)?[5-9]\d\s*%\s*(?:off|discount)\b`),
      rx(String.raw`[5-9]\d\s*%\s*(?:छूट|डिस्काउंट)`),
    ],
    all: [
      [rx(String.raw`\b(?:iphone|samsung|tv|laptop|macbook|ps5|smartphone|mobile|gold|watch|fridge|\bac\b)`), rx(String.raw`(?:आईफोन|टीवी|लैपटॉप|मोबाइल|सोना)`)],
      [rx(String.raw`\b(?:limited|today only|hurry|only \d+|stock|ends|last day|order now)\b`), rx(String.raw`(?:सीमित|आज ही|जल्दी)`)],
    ],
  },
  {
    id: 'task-job-scam', weight: 25,
    title: '“Earn daily” for liking videos or simple tasks',
    explanation: 'Being paid daily for liking videos, ratings or simple tasks is a known scam that starts small and then asks for deposits.',
    patterns: [
      rx(String.raw`\b(?:earn|income|salary)\b[^.!?\n]{0,40}\b(?:daily|per day|a day|per hour|hourly)\b[^.!?\n]{0,80}\b(?:like|liking|subscribe|rating|review|task|tasks|youtube|video|videos|typing|data entry)\b`),
      rx(String.raw`\bwork from home\b[^.!?\n]{0,80}\b(?:earn|income)\b[^.!?\n]{0,40}\b(?:daily|per day)\b`),
      rx(String.raw`(?:वीडियो|लाइक)[^.!?\n]{0,50}(?:रोज|प्रतिदिन)[^.!?\n]{0,30}(?:कमाएं|कमाओ|कमाइए)`),
    ],
  },
]

export const EXTRA_COMBINATIONS = [
  { id: 'combo-digital-arrest', bonus: 15, title: 'Arrest claim with a demand or secrecy', requires: [['digital-arrest'], ['threat', 'upfront-payment', 'gov-impersonation', 'safe-account-demand']],
    explanation: 'An “arrest” claim together with a threat, a demand for money or an order to keep it secret is the classic digital-arrest pattern.' },
]

export const EXTRA_ADVICE = {
  'digital-arrest': 'Hang up. No agency arrests people over a video call or asks for money to “clear your name”. Tell a family member and call 1930.',
  'fake-scholarship': 'Apply for scholarships only on the official portal (for example scholarships.gov.in) typed into your browser. Never pay a fee to receive one.',
  'fake-telecom-offer': 'Check offers only inside your operator’s official app. Free recharge links are a trap.',
  'sim-block-scam': 'Do not call back or click. Visit your operator’s store or official app to check your SIM status.',
  'whatsapp-takeover': 'Do not forward any code. Tell the person you will call them on their usual number. Turn on two-step verification in WhatsApp.',
  'qr-payment-scam': 'Do not scan the code. You never scan or enter a PIN to receive money.',
  'recovery-agent': 'Do not pay anyone to “recover” money. Report on 1930 and cybercrime.gov.in; the service is free.',
  'fake-loan': 'Use only RBI-registered lenders and never pay a fee before a loan is paid out.',
  'fake-shopping-offer': 'Open the shopping app yourself instead of using the link, and compare the price there.',
  'task-job-scam': 'Never deposit money to unlock “task earnings”. Verify any employer independently.',
}

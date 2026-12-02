// Cybercrime Complaint Toolkit (Module 7): English content.
//
// How it is built
//   ITEM_LIB    every checklist item once, with a stable id. Hindi text is looked up by the same id.
//   CATEGORIES  the 8 incident types. Each lists which item ids appear in which group, so a UPI
//               checklist never shows card items and so on.
//
// Every item has a `tag` that says what kind of item it is (see TAGS):
//   form      information the official reporting form usually asks for
//   helps     extra evidence that can help explain the incident
//   now       something to do straight away
//   optional  only relevant in some cases
// Nothing here is mandatory. A person can report with whatever they have.
//
// The portal's own pages always take precedence. Re-check this content before each release.

export const TAGS = ['form', 'helps', 'now', 'optional']
export const GROUPS = ['incident', 'documents', 'evidence', 'actions']

const SAFE_ID_HINT =
  'The official portal may ask for details of an identity document. Enter them only on the official portal. Never send an ID document to SeniorShield, or to anyone who contacts you offering to "help".'
const CARD_HINT =
  'The official form may ask for account or card details. Enter them only on the official portal. Never type your full card number, CVV, PIN, password or OTP anywhere else, including SeniorShield.'
const BANK_CONTACT_HINT =
  'Use the number printed on your card or passbook, the bank’s official app, or the bank’s official website. Do not use a number from a message, a search result or a social-media post.'

export const ITEM_LIB = {
  // ---------- Incident information ----------
  when: { tag: 'form', text: 'Date and approximate time of the incident', hint: 'A good estimate is enough. Your call log, message times or payment history can help you work it out.' },
  story: { tag: 'form', text: 'A short account of what happened, in the order it happened', hint: 'Write four to six short lines: who contacted you, how, what they asked, what you did, and what happened next. Simple words are fine.' },
  amount: { tag: 'form', text: 'Amount of money lost, demanded or at risk' },
  amountIfLost: { tag: 'optional', text: 'Amount of money lost, only if you lost any' },
  txnWhen: { tag: 'form', text: 'Date and time of each transaction', hint: 'You can read this from your bank SMS, your payment app history or your bank statement.' },
  bank: { tag: 'form', text: 'Name of your bank' },
  upiApp: { tag: 'form', text: 'The UPI app or payment provider you used' },
  txnId: { tag: 'form', text: 'Transaction ID, UTR or RRN, exactly as shown in your payment app or bank record', hint: 'Open the payment in your app’s history and tap it. The reference may be labelled UPI transaction ID, UTR or RRN. Copy it exactly as shown; do not retype it from memory.' },
  recipient: { tag: 'form', text: 'UPI ID, account details or name of the recipient, as shown in the transaction record', hint: 'It appears in the transaction details. Copy what is shown; you do not have to know who the person really is.' },
  affectedCard: { tag: 'form', text: 'Which card or account was affected (bank name and type only)', hint: CARD_HINT },
  cardTxn: { tag: 'form', text: 'Transaction reference number, date and amount of each unauthorised transaction', hint: 'These are on your bank’s alert messages and in your statement.' },
  idDetails: { tag: 'form', text: 'Details of your identity document, only if the official form asks for them', hint: SAFE_ID_HINT },
  contact: { tag: 'helps', text: 'A mobile number and email address you can use during the process', hint: 'Official portals and banks may send updates or codes to your contact details. Never share a code with anyone who calls or messages you.' },
  disclosed: { tag: 'helps', text: 'What you shared or did: clicked a link, shared a code, installed an app, or approved a payment', hint: 'Be honest and specific. This helps the bank and the police understand what needs to be secured. Being tricked is not your fault.' },
  suspect: { tag: 'helps', text: 'Whatever you know about the suspect: phone number, UPI ID, email, website or profile name', hint: 'You may not have any of these. That is fine. Report with what you have.' },
  kycClaim: { tag: 'helps', text: 'What the message or caller claimed (for example "your account will be blocked today")' },
  profileId: { tag: 'helps', text: 'Profile name, username, account ID or profile link of the impersonator' },
  genuine: { tag: 'optional', text: 'Details of the real person or organisation being impersonated', hint: 'For example the name of the relative, or the organisation whose name was misused. Do not give anyone else’s private details beyond what is needed.' },
  siteDetails: { tag: 'helps', text: 'Website, app, seller or recruiter details: name, web address, phone number' },
  orderDetails: { tag: 'helps', text: 'Order number, job offer or listing details' },
  claim: { tag: 'helps', text: 'What was advertised or promised: the product, the job or the investment return' },
  platform: { tag: 'helps', text: 'Name and web address of the platform, website or app' },
  operator: { tag: 'helps', text: 'Name and contact details used by the suspected operator or "adviser"' },
  returns: { tag: 'helps', text: 'The returns or profit that were promised, and who promised them' },
  withdrawal: { tag: 'helps', text: 'Details of any withdrawal requests and the replies or extra fees demanded' },
  appName: { tag: 'helps', text: 'Name of the app that was installed, if you know it', hint: 'Look in your phone’s list of apps. If you are not sure, write down the time you installed it and who asked you to.' },
  installTime: { tag: 'helps', text: 'Approximate time the app was installed and how long the call lasted' },
  permissions: { tag: 'helps', text: 'Information, codes or permissions you remember sharing or allowing' },
  unauthTxn: { tag: 'helps', text: 'Details of any unauthorised transactions that followed' },

  // ---------- Documents and records ----------
  receipt: { tag: 'helps', text: 'Transaction receipt or payment confirmation', hint: 'Your payment app usually lets you view or share a receipt for each payment.' },
  statement: { tag: 'helps', text: 'Bank statement or account entry showing the debit', hint: 'Download it from your bank’s official app or website. A screenshot of the debit entry is also useful.' },
  statementIfLost: { tag: 'optional', text: 'Bank statement or account entry, only if money was taken' },
  receiptIfPaid: { tag: 'optional', text: 'Payment receipt or transaction reference, only if you paid something' },
  bankAlert: { tag: 'helps', text: 'Bank or card alert messages (SMS or email) about the unauthorised transaction' },
  bankRef: { tag: 'helps', text: 'Any complaint or reference number already received from your bank, payment provider or the cybercrime portal', hint: 'If you have not contacted anyone yet, skip this for now. You can add it later.' },
  cardStatement: { tag: 'helps', text: 'Card or net-banking statement showing the unauthorised entries' },
  paymentRecords: { tag: 'helps', text: 'Payment receipts and transaction references for every payment you made', hint: 'List each payment separately: date, amount, how you paid and where it went.' },
  accountRecords: { tag: 'helps', text: 'Account statements or investment records available to you', hint: 'Save what the platform shows now. It may disappear or become inaccessible later.' },

  // ---------- Evidence ----------
  shotTxn: { tag: 'helps', text: 'Screenshot of the transaction in your payment app' },
  shotRequest: { tag: 'helps', text: 'Screenshots of the suspicious UPI request, QR code, payment link or refund claim' },
  shotMessage: { tag: 'helps', text: 'Screenshots of the suspicious SMS, WhatsApp message or email, showing the sender', hint: 'Capture the whole screen so that the sender’s number or address and the time are visible.' },
  chats: { tag: 'helps', text: 'Chat messages, SMS messages, emails or call details linked to the incident', hint: 'Do not delete the chat, even if it is upsetting. If you want to block the sender, save your screenshots first.' },
  chatTranscript: { tag: 'helps', text: 'Screenshots or an export of the chat history with the impersonator' },
  callLog: { tag: 'helps', text: 'Call log entries showing the suspicious number, date, time and length of call' },
  fakeLink: { tag: 'helps', text: 'The suspicious link, copied as text (do not open it again)', hint: 'Press and hold the link and choose Copy, or take a screenshot of it. Do not tap it again.' },
  shotSite: { tag: 'helps', text: 'Screenshots of any website or page where you entered details' },
  shotProfile: { tag: 'helps', text: 'Screenshots of the fake profile or account, including its name and profile link', hint: 'Profiles are often removed quickly. Capture them now.' },
  shotAd: { tag: 'helps', text: 'Screenshots or saved copies of the advertisement, listing, website or app page', hint: 'Capture it before it disappears. Include the web address, the price or promise, and the date if you can.' },
  correspondence: { tag: 'helps', text: 'Chat and email correspondence with the seller, recruiter or operator' },
  shotBalance: { tag: 'helps', text: 'Screenshots of your balance, profit figures and withdrawal screens on the platform', hint: 'A balance shown on a screen does not prove the money exists, but it records what you were told.' },
  suspectNumbers: { tag: 'helps', text: 'Phone numbers, account details and web addresses linked to the other side, if available' },
  callDetails: { tag: 'helps', text: 'Suspicious phone numbers and messages from the person who guided you' },
  timeline: { tag: 'helps', text: 'A dated list of events, with amounts, in the order they happened', hint: 'A simple list on paper is enough: date, what happened, amount.' },

  // ---------- Immediate actions ----------
  actStop: { tag: 'now', text: 'Stop replying to the suspected scammer and do not send any more money', hint: 'A scammer may keep pressing, threaten you or promise to "fix" it. You can simply stop.' },
  actKeep: { tag: 'now', text: 'Keep all messages, screenshots and records exactly as they are' },
  actBank: { tag: 'now', text: 'Contact your bank or payment provider now through an official channel', hint: BANK_CONTACT_HINT + ' Tell them what happened and follow their instructions about securing the account.' },
  actBankIfPaid: { tag: 'now', text: 'If money was sent or taken, contact your bank or payment provider now through an official channel', hint: BANK_CONTACT_HINT },
  actCardBlock: { tag: 'now', text: 'Ask your bank, through its official process, to block or secure the affected card or account', hint: BANK_CONTACT_HINT },
  actReport: { tag: 'now', text: 'Report financial fraud promptly: call 1930 or use the official cybercrime portal', hint: 'Do this as early as you can. A bank complaint is not the same as a cybercrime complaint, so do both.' },
  actReportAny: { tag: 'now', text: 'Report the incident through the official cybercrime portal', hint: 'If money was lost, call 1930 as well.' },
  actSaveRef: { tag: 'now', text: 'Save any complaint or acknowledgement number you receive' },
  actPasswords: { tag: 'now', text: 'Change the passwords of any account that may be affected, using the official app or website on a device you trust' },
  actVerifyOfficial: { tag: 'now', text: 'Check the claim yourself: open your bank’s official app or website, or visit the branch', hint: 'Type the website address yourself or use the official app. Do not use the link or the phone number in the message.' },
  actVerifyReal: { tag: 'now', text: 'Check the request with the real person using a different, trusted way', hint: 'For example, ring the number you already have saved for them, or ask another family member.' },
  actPlatform: { tag: 'now', text: 'Report the fake account or listing to the platform using its report option' },
  actPlatformAds: { tag: 'now', text: 'Report the seller, listing or recruiter to the shopping or job platform, if there is one' },
  actSecureAccount: { tag: 'now', text: 'If your WhatsApp or social-media account may have been taken over, get it back and turn on two-step verification', hint: 'On WhatsApp you can enter your number again and log in with the code sent to you; this should sign out the other person. Never share that code with anyone.' },
  actWarn: { tag: 'now', text: 'Warn family and friends that your number or profile is being misused, so they do not send money' },
  actEndSession: { tag: 'now', text: 'Stop the session: turn off Wi-Fi and mobile data (or switch on airplane mode)', hint: 'This cuts the live connection straight away. Then close the app. You can turn the internet back on later, after the app is removed.' },
  actUninstall: { tag: 'now', text: 'Uninstall the remote-access app, then use another trusted phone or device for banking', hint: 'Open Settings, then Apps, choose the app and tap Uninstall. If you are not sure how, ask someone you trust to sit with you.' },
  actNoFees: { tag: 'now', text: 'Do not pay any extra "tax", "unlock" or "recovery" fee', hint: 'A demand for more money to release your money is a common second trap.' },
  actNoRecovery: { tag: 'now', text: 'Do not pay or give access to anyone who promises to recover your money for a fee' },
  actBlockLater: { tag: 'now', text: 'Block the number or profile only after you have saved the evidence' },
}

// The 8 incident categories. `groups` lists item ids for each group. `links` are keys of OFFICIAL_LINKS.
export const CATEGORIES = [
  {
    id: 'upi',
    icon: '📲',
    title: 'UPI payment fraud or unauthorised UPI transaction',
    description: 'Sent money to a stranger, approved a request, scanned a QR code, or an unknown payment left your account.',
    intro: 'This covers tricked payments, fake refund or cashback requests, fraudulent QR codes, fake support callers and unauthorised UPI debits.',
    note: 'Entering your UPI PIN authorises a payment. A PIN is not required just to receive money. SeniorShield cannot promise that money will be recovered, but reporting quickly gives banks and the authorities the best chance to act.',
    groups: {
      incident: ['txnWhen', 'amount', 'bank', 'upiApp', 'txnId', 'recipient', 'story', 'disclosed', 'idDetails', 'contact'],
      documents: ['receipt', 'statement', 'bankRef'],
      evidence: ['shotTxn', 'shotRequest', 'chats', 'suspect'],
      actions: ['actBank', 'actReport', 'actKeep', 'actStop', 'actSaveRef'],
    },
    links: ['helpline', 'portal', 'portalFaq', 'portalLogin', 'npciSafety'],
    next: ['Follow your bank’s or payment provider’s instructions on disputing the transaction. Ask what they need from you and how long it takes.'],
    ifActed: [
      { id: 'approved', title: 'If you already approved a request or entered your UPI PIN', steps: ['Call your bank or payment provider now through an official channel and tell them the payment was made because of a scam.', 'Call 1930 or report on the official portal as soon as you can. Speed matters.', 'Do not make any more payments, even if the caller says it will "cancel" the first one.', 'Save the transaction details (including the transaction ID or UTR) and the messages.'] },
      { id: 'scanned', title: 'If you scanned a QR code but did not enter your PIN', steps: ['Close the screen without entering anything.', 'Open your transaction history and make sure nothing was sent.', 'Save a screenshot of the QR code or message for reporting.'] },
    ],
    safetyCard: 'upi-collect',
  },
  {
    id: 'card',
    icon: '💳',
    title: 'Credit card, debit card or internet banking fraud',
    description: 'Card or net-banking money was used without your permission, or you gave card details to a fraudster.',
    intro: 'This covers unauthorised card or net-banking transactions, and cases where you were tricked into entering card or login details.',
    note: 'Never type your full card number, CVV, PIN, password or OTP into SeniorShield. This toolkit does not ask for them. Contact your bank first through an official channel to secure the card or account.',
    groups: {
      incident: ['txnWhen', 'cardTxn', 'bank', 'affectedCard', 'story', 'disclosed', 'idDetails', 'contact'],
      documents: ['cardStatement', 'bankAlert', 'bankRef'],
      evidence: ['shotMessage', 'fakeLink', 'chats', 'suspect'],
      actions: ['actCardBlock', 'actBank', 'actReport', 'actKeep', 'actPasswords', 'actSaveRef'],
    },
    links: ['helpline', 'portal', 'portalFaq', 'portalLogin', 'rbi'],
    next: ['Keep checking your statements for the next few weeks and tell your bank about anything you do not recognise.'],
    ifActed: [
      { id: 'gave-card', title: 'If you gave your card details or CVV to someone', steps: ['Call your bank through an official channel and ask them to block or replace the card.', 'Check your recent transactions and tell the bank about any you do not recognise.', 'Report it on the official portal, or call 1930 if money was taken.'] },
      { id: 'gave-otp', title: 'If you shared an OTP, PIN or password', steps: ['Call your bank immediately through an official channel.', 'Change the password or PIN using the official app or website on a device you trust.', 'Report it promptly through the official channels.'] },
    ],
    safetyCard: 'credentials',
  },
  {
    id: 'kyc',
    icon: '🏦',
    title: 'Fake KYC, account-blocking or OTP scam',
    description: 'A message or call said your account, SIM or wallet would be blocked, and asked for a link, an app or an OTP.',
    intro: 'This covers fake KYC updates, account-blocking threats, fake customer-support calls and requests for OTPs.',
    note: 'Not every KYC message is fake, and not every one is real. Do not decide from the message itself. Check through your bank’s official app, website or branch, or a contact number you find yourself.',
    groups: {
      incident: ['when', 'kycClaim', 'story', 'disclosed', 'amountIfLost', 'idDetails', 'contact'],
      documents: ['statementIfLost', 'bankRef'],
      evidence: ['shotMessage', 'suspectNumbers', 'fakeLink', 'callLog', 'shotSite'],
      actions: ['actStop', 'actVerifyOfficial', 'actBank', 'actPasswords', 'actReport', 'actKeep', 'actSaveRef'],
    },
    links: ['helpline', 'portal', 'portalFaq', 'portalLogin', 'rbi'],
    next: ['If you shared any code or password, tell your bank today even if no money has gone yet.'],
    ifActed: [
      { id: 'clicked', title: 'If you clicked a link', steps: ['Do not enter any details. Close the page.', 'If a file or app was downloaded, delete or uninstall it.', 'Keep a screenshot of the message, then watch your account for unusual entries.'] },
      { id: 'credentials', title: 'If you entered your login, card or other details on the website', steps: ['Call your bank through an official channel and ask them to secure the account or card.', 'Change your password and PIN using the official app on a device you trust.', 'Check recent transactions and report any you do not recognise.', 'Report it on the official portal.'] },
      { id: 'otp', title: 'If you shared an OTP', steps: ['Call your bank immediately through an official channel.', 'Check for any payment or change made in the last few minutes.', 'If money was taken, call 1930 and report on the portal.'] },
      { id: 'app', title: 'If you installed an app', steps: ['Turn off Wi-Fi and mobile data, then uninstall the app.', 'Use another trusted phone to call your bank.', 'Change passwords from a trusted device.'] },
      { id: 'authorised', title: 'If you authorised a transaction', steps: ['Call your bank at once through an official channel.', 'Save the transaction details and the messages.', 'Call 1930 or report on the official portal promptly.'] },
    ],
    safetyCard: 'kyc-suspension',
  },
  {
    id: 'impersonation',
    icon: '💬',
    title: 'WhatsApp or social-media impersonation',
    description: 'Someone pretended to be a relative, friend or official, a fake profile appeared, or an account was taken over.',
    intro: 'This covers a scammer posing as a relative or friend, a hacked account asking for money, fake profiles, and people pretending to be public officials or organisations.',
    note: 'Check any urgent request for money with the real person using a different, trusted way, such as ringing the number you already have for them.',
    groups: {
      incident: ['when', 'profileId', 'genuine', 'story', 'amountIfLost', 'disclosed', 'idDetails', 'contact'],
      documents: ['receiptIfPaid', 'statementIfLost'],
      evidence: ['shotProfile', 'chatTranscript', 'suspectNumbers', 'callLog'],
      actions: ['actVerifyReal', 'actPlatform', 'actSecureAccount', 'actWarn', 'actBankIfPaid', 'actReportAny', 'actKeep'],
    },
    links: ['helpline', 'portal', 'portalFaq', 'portalLogin'],
    next: ['Keep warning family and friends until the fake profile is removed.'],
    ifActed: [
      { id: 'sent', title: 'If you already sent money', steps: ['Call your bank or payment provider now through an official channel.', 'Call 1930 or report on the official portal promptly.', 'Save the payment receipt and the chat.'] },
      { id: 'code', title: 'If you shared a verification code or lost access to your account', steps: ['Enter your number on the app again and log in with the new code to take the account back.', 'Turn on two-step verification and never share that code.', 'Tell your contacts not to send money to anyone using your number.'] },
    ],
    safetyCard: 'whatsapp',
  },
  {
    id: 'shopping',
    icon: '🛒',
    title: 'Online shopping, fake delivery, job or advance-fee scam',
    description: 'You paid for goods, a delivery fee, a job or a prize that was not genuine, or were asked for money up front.',
    intro: 'This covers fake online shops, fake courier or customs messages, fake job offers and any scam that asks for a payment first.',
    note: 'A fee being asked is a reason to verify carefully, not proof of fraud by itself. For jobs, a demand for money for an offer, interview, registration or guaranteed placement deserves careful independent checking before you pay anything.',
    groups: {
      incident: ['when', 'siteDetails', 'orderDetails', 'claim', 'amount', 'story', 'timeline', 'idDetails', 'contact'],
      documents: ['paymentRecords', 'statementIfLost', 'bankRef'],
      evidence: ['shotAd', 'correspondence', 'suspectNumbers'],
      actions: ['actKeep', 'actStop', 'actBankIfPaid', 'actReport', 'actPlatformAds', 'actNoFees', 'actSaveRef'],
    },
    links: ['helpline', 'portal', 'portalFaq', 'portalLogin'],
    next: ['Save the advertisement, order record and chats before the seller removes them.'],
    ifActed: [
      { id: 'paid', title: 'If you already paid', steps: ['Contact your bank or payment provider through an official channel.', 'Save the receipt and the transaction reference.', 'Do not pay any more "fees" to get the money or goods released.', 'Report it on the official portal, or call 1930.'] },
      { id: 'card-entered', title: 'If you entered card details on the website', steps: ['Call your bank through an official channel and ask them to block the card.', 'Check your statement for unfamiliar entries.', 'Save screenshots of the website before it disappears.'] },
    ],
    safetyCard: 'shopping',
  },
  {
    id: 'investment',
    icon: '📈',
    title: 'Investment, trading or guaranteed-return scam',
    description: 'You invested money after a promise of high or guaranteed returns, and cannot withdraw it or are asked for more.',
    intro: 'This covers fake trading platforms, guaranteed-profit schemes and group tips, and cases where you were asked for more money to withdraw.',
    note: 'A promised return, or a balance shown on a screen, is not proof that an investment is real. Do not pay extra taxes, unlocking fees or recovery fees without independent verification.',
    groups: {
      incident: ['when', 'platform', 'operator', 'returns', 'amount', 'withdrawal', 'story', 'timeline', 'idDetails', 'contact'],
      documents: ['paymentRecords', 'accountRecords', 'bankRef'],
      evidence: ['correspondence', 'shotBalance', 'shotAd', 'suspectNumbers'],
      actions: ['actStop', 'actNoFees', 'actNoRecovery', 'actBankIfPaid', 'actReport', 'actKeep', 'actSaveRef'],
    },
    links: ['helpline', 'portal', 'portalFaq', 'portalLogin', 'rbi'],
    next: ['Be careful of anyone who contacts you later offering to get your money back for a fee.'],
    ifActed: [
      { id: 'more-fees', title: 'If you were asked for more money to withdraw', steps: ['Stop paying. Another payment will not release the first one.', 'Save every message and payment record.', 'Report it on the official portal, or call 1930.'] },
    ],
    safetyCard: 'investment',
  },
  {
    id: 'remote',
    icon: '🖥️',
    title: 'Remote-access application or screen-sharing scam',
    description: 'Someone asked you to install an app or share your screen, and may have seen or used your phone or banking.',
    intro: 'This covers calls that ask you to install a remote-support app or share your screen to "fix" a problem, and any unauthorised transactions that followed.',
    note: 'Do not follow any money or banking instructions while an unknown person can see or control your device. Keep the steps simple: end the session, remove the app, then contact your bank from a trusted phone.',
    groups: {
      incident: ['when', 'appName', 'installTime', 'permissions', 'unauthTxn', 'amountIfLost', 'story', 'idDetails', 'contact'],
      documents: ['statementIfLost', 'bankAlert', 'bankRef'],
      evidence: ['chats', 'callLog', 'callDetails'],
      actions: ['actEndSession', 'actUninstall', 'actBank', 'actPasswords', 'actReport', 'actKeep', 'actSaveRef'],
    },
    links: ['helpline', 'portal', 'portalFaq', 'portalLogin', 'rbi'],
    next: ['Ask someone you trust to check your phone for apps you do not recognise, and keep watching your accounts.'],
    ifActed: [
      { id: 'still-connected', title: 'If the person is still connected right now', steps: ['Turn off Wi-Fi and mobile data, or switch on airplane mode.', 'Close the app, then uninstall it.', 'Use another trusted phone to call your bank.'] },
      { id: 'banking', title: 'If you opened banking or UPI while they were connected', steps: ['Call your bank through an official channel from another phone.', 'Change passwords and PINs from a trusted device after the app is removed.', 'Check recent transactions and report any you do not recognise.'] },
      { id: 'codes', title: 'If you read out or shared codes', steps: ['Tell your bank straight away.', 'Report it on the official portal, or call 1930 if money was taken.'] },
    ],
    safetyCard: 'remote-access',
  },
  {
    id: 'attempt',
    icon: '🛡️',
    title: 'Attempted scam with no financial loss',
    description: 'You received a suspicious message, call, link or profile, but did not lose money.',
    intro: 'This covers suspicious messages, phishing links, impersonation attempts, fake profiles, fraudulent numbers, threats and suspected malicious websites.',
    note: 'No bank statement or payment receipt is needed if no money moved. Your screenshots and the sender’s details are what help most. Reporting an attempt can help protect other people.',
    groups: {
      incident: ['when', 'story', 'suspect', 'disclosed', 'contact'],
      documents: [],
      evidence: ['shotMessage', 'fakeLink', 'chats', 'callLog', 'shotProfile', 'shotSite'],
      actions: ['actStop', 'actKeep', 'actBlockLater', 'actReportAny'],
    },
    links: ['helpline', 'portal', 'portalFaq', 'portalLogin'],
    next: ['If something later goes wrong (a payment or a shared code), come back and choose the matching category.'],
    ifActed: [],
    safetyCard: null,
  },
]

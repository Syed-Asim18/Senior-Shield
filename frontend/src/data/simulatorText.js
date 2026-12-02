// Screen text for the Scam Simulator. Kept together so a future translation module can swap it.
export const SIM_TEXT = {
  badge: '🎯 Practice',
  title: 'Scam Simulator',
  lead: 'Practice spotting scams in a safe environment.',
  reassure: 'You cannot lose money here. These are simulated situations designed to help you recognize warning signs.',

  practiceLabel: 'PRACTICE SCENARIO — SIMULATED',
  practiceNote: 'This is not a real message or call. Nothing here can be clicked or paid.',
  question: 'What would you do?',
  unsureText: "I'm not sure — I would stop and verify first.",
  from: 'From:',
  progressAria: 'Practice progress',
  yourSafe: '✔ Your choice: safe',
  yourRisky: '✖ Your choice: risky',
  safestMark: '✔ Safest choice',
  revealScam: 'Be careful — this is a simulated scam.',
  revealGenuine: 'This message does not show obvious scam indicators.',
  revealVerify: 'Verify through the official app or website if you are unsure.',
  genuineTitle: 'Why it looks ordinary',
  fakeButtonNote: 'Shown in the message (not clickable here)',

  progressOf: (n, total) => `Scenario ${n} of ${total}`,
  completed: (done, total) => `${done} / ${total} completed`,

  goodTitle: 'Good decision',
  goodBody: 'You chose the safer option.',
  unsureBody: 'You chose to stop and verify first. That is always a safe choice.',
  riskTitle: 'Be careful',
  riskBody: 'This action could put your information or money at risk.',
  whyTitle: 'Why?',
  warningTitle: 'Warning signs',
  safestTitle: 'Safest action',
  safestChoice: 'The safest choice was',
  betterHabit: 'Better habit: verify using an official channel you find yourself.',
  next: 'Try Another Scenario',
  seeSummary: 'See My Summary',

  summaryTitle: 'Well Done!',
  summaryLead: (total, scams, genuine) => `You practiced ${total} situations: ${scams} scams and ${genuine} genuine messages.`,
  safeDecisions: (safe, total) => `Safe decisions: ${safe} / ${total}`,
  remember: 'Remember: when something feels urgent or unexpected, stop and verify.',
  summaryNote: 'This is practice only. It is not a test or a certificate.',
  reviewTitle: 'Your choices',
  safeMark: '✅ Safe',
  riskMark: '⚠️ Risky',
  again: 'Practice Again',
  learnMore: 'Learn More',
  checkMessage: 'Check a Message',
  getHelp: 'Emergency Help',

}

export const UNSURE_CHOICE = { id: 'unsure', text: SIM_TEXT.unsureText }

// The SeniorShield Risk Score scale. Each level covers a range of scores from 0 to 100.
export const RISK_LEVELS = [
  {
    id: 'low', icon: '🟢', label: 'Low Risk', min: 0, max: 20,
    summary: 'No major suspicious patterns were detected.',
    note: 'Still verify unexpected requests independently.',
  },
  {
    id: 'careful', icon: '🟡', label: 'Be Careful', min: 21, max: 40,
    summary: 'Some patterns deserve caution.',
    note: 'Take a moment to check before you reply, click or pay.',
  },
  {
    id: 'suspicious', icon: '🟠', label: 'Suspicious', min: 41, max: 60,
    summary: 'This message contains warning signs commonly seen in scams.',
    note: 'Do not act on it until you have checked it another way.',
  },
  {
    id: 'high', icon: '🔴', label: 'High Risk', min: 61, max: 80,
    summary: 'This message contains several strong warning signs.',
    note: 'Do not send money or private details.',
  },
  {
    id: 'very-high', icon: '🚨', label: 'Very High Risk', min: 81, max: 100,
    summary: 'This message contains multiple patterns commonly associated with scams.',
    note: 'Do not send money or share any sensitive information.',
  },
]

export function getRiskLevel(score) {
  return RISK_LEVELS.find((level) => score >= level.min && score <= level.max) ?? RISK_LEVELS[0]
}

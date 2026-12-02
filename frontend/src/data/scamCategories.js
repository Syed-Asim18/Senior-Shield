// Maps warning signs (rule ids and link-scanner findings) to a plain scam category.
// A category is only reported when something specific supports it ("when supported"); the ML spam
// classifier alone can only support the generic 'generic_spam' category.
export const RULE_CATEGORY = {
  'otp-request': 'otp_theft', 'upi-pin-request': 'upi_fraud', 'receive-money-pin': 'upi_fraud', 'qr-payment-scam': 'upi_fraud',
  'card-credentials-request': 'credential_theft', 'kyc-pretext': 'fake_kyc', 'bank-impersonation': 'bank_impersonation',
  'gov-impersonation': 'govt_impersonation', 'digital-arrest': 'digital_arrest', 'safe-account-demand': 'digital_arrest', 'remote-access': 'remote_access',
  prize: 'prize_lottery', 'guaranteed-returns': 'investment', 'unrealistic-returns': 'investment',
  'job-fee': 'fake_job', 'task-job-scam': 'fake_job', 'delivery-scam': 'courier', 'refund-scam': 'refund',
  'fake-scholarship': 'scholarship', 'fake-telecom-offer': 'telecom_offer', 'sim-block-scam': 'telecom_offer',
  'whatsapp-takeover': 'whatsapp_takeover', 'recovery-agent': 'recovery_agent', 'fake-loan': 'fake_loan',
  'fake-shopping-offer': 'fake_shopping', 'link-prompt': 'phishing', 'suspicious-url': 'phishing',
  'combo-kyc': 'fake_kyc', 'combo-prize-payment': 'prize_lottery', 'combo-bank-credentials': 'bank_impersonation',
  'combo-investment': 'investment', 'combo-delivery': 'courier', 'combo-job': 'fake_job', 'combo-gov': 'govt_impersonation',
  'combo-remote': 'remote_access', 'combo-refund': 'refund', 'combo-digital-arrest': 'digital_arrest',
}

// What a link's claims (from the backend Link Scanner) suggest.
export const CLAIM_CATEGORY = {
  free_recharge: 'telecom_offer', giveaway: 'prize_lottery', voucher: 'prize_lottery', cashback: 'prize_lottery', lottery: 'prize_lottery',
  scholarship: 'scholarship', govt_aid: 'scholarship', kyc: 'fake_kyc', suspension: 'fake_kyc', discount: 'fake_shopping',
  job: 'fake_job', refund: 'refund',
}

export const CATEGORY_IDS = [
  'upi_fraud', 'otp_theft', 'credential_theft', 'fake_kyc', 'bank_impersonation', 'govt_impersonation', 'digital_arrest',
  'remote_access', 'prize_lottery', 'investment', 'fake_job', 'courier', 'refund', 'scholarship', 'telecom_offer',
  'whatsapp_takeover', 'recovery_agent', 'fake_loan', 'fake_shopping', 'phishing', 'generic_spam',
]

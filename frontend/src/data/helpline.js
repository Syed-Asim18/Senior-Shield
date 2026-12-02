// The cybercrime helpline number. Official resources shown on the Help page are in officialResources.js.
export const CYBERCRIME_HELPLINE = {
  title: 'Cyber Crime Helpline',
  number: '1930',
  note: 'Use official government channels when reporting cybercrime.',
}

// National Cyber Crime Reporting Portal (run under the Indian Cyber Crime Coordination Centre, I4C,
// Ministry of Home Affairs). Verified on 6 Oct 2026:
//   - the live site states "Website Content Managed by Ministry of Home Affairs, Govt. of India"
//   - MHA answers in Parliament (Lok Sabha, 5 Dec 2023 and 4 Feb 2025; Rajya Sabha, 12 Mar 2025)
//     give this exact address for the portal.
// Re-check before each release. If this is left empty, the site shows
// "Official portal link will be added after verification." instead of a button.
export const OFFICIAL_CYBERCRIME_PORTAL = 'https://cybercrime.gov.in'

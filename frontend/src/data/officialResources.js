// Official resources shown on the Help page. Only addresses that were checked against the
// official websites are listed here. Re-check them before each release.
//   cybercrime.gov.in : live site states its content is managed by the Ministry of Home Affairs;
//                       RBI also tells people to report cybercrime there or call 1930.
//   RBI               : "RBI Kehta Hai" fraud awareness page on the RBI website.
//   NPCI              : "UPI Safety Shield" page on the NPCI website.
// The helpline number and portal address are kept in helpline.js.
export const OFFICIAL_SOURCES = [
  { id: 'rbi', url: 'https://website.rbi.org.in/web/rbi/rbi-kehta-hai/fraud-emails-calls-and-smses' },
  { id: 'npci', url: 'https://npci.org.in/what-we-do/upi/upi-safety-shield' },
]

// Links used by the Complaint Toolkit and the Scam Safety Cards (Module 7).
// `portal`, `portalFaq` and `portalLogin` are the National Cyber Crime Reporting Portal addresses given in the
// project brief; the home page address is the one verified in Module 6. `rbi` and `npciSafety` are the verified
// pages above. Names shown to people are in the language bundle (ui.toolkit.links).
// Re-check every address before each release. The portal's own pages are the final authority.
export const OFFICIAL_LINKS = {
  portal: { url: 'https://cybercrime.gov.in' },
  portalFaq: { url: 'https://cybercrime.gov.in/Webform/FAQ.aspx' },
  portalLogin: { url: 'https://cybercrime.gov.in/Webform/Crime_AuthoLogin.aspx' },
  rbi: { url: OFFICIAL_SOURCES[0].url },
  npciSafety: { url: OFFICIAL_SOURCES[1].url },
  helpline: { tel: '1930' },
}

// Two NPCI addresses were also named in the brief (fraud-awareness and register-a-complaint). They could not be
// opened from the build environment, so they are NOT shown anywhere. Add them to OFFICIAL_LINKS once checked:
//   https://www.npci.org.in/fraud-awareness
//   https://www.npci.org.in/register-a-complaint
export const UNVERIFIED_LINKS = ['https://www.npci.org.in/fraud-awareness', 'https://www.npci.org.in/register-a-complaint']

// Hindi (Devanagari) patterns for the Message Verifier. They are ADDED to the English patterns in
// scamPatterns.js, so the same rules, weights and combinations apply to Hindi messages.
// Notes for editors:
//  - Write patterns without the nukta dot (the analyzer removes it from messages first).
//  - Do not use \b: it does not work with Devanagari letters.
//  - This covers common Hindi phrasings only. Romanised Hindi ("otp batao") is not covered.
const rx = (source) => new RegExp(source, 'i')
const AMT = String.raw`(?:₹|रु\.?|रुपये?|rs\.?)\s*\d[\d,]*`
const GIVE = String.raw`(?:बता(?:इए|ईए|इये|ए[ंँ]|ओ|ना)|बोलि[एये]|बोलो|शेयर\s*कर(?:े[ंँ]|ो|ना|िए)|साझा\s*कर(?:े[ंँ]|ो|ना|िए)|दीजि[एये]|भेजि[एये]|भेजे[ंँ]|भेजो|सुनाइए)`
const ENTER = String.raw`(?:दर्ज\s*कर(?:े[ंँ]|ो|ना|िए)|डाल(?:े[ंँ]|ो|ना|िए)|टाइप\s*कर(?:े[ंँ]|ो)|enter|${GIVE})`
const OTP = String.raw`(?:ओटीपी|ओ\.?टी\.?पी|otp|वन\s*टाइम\s*पासवर्ड|वेरिफिकेशन\s*कोड|सत्यापन\s*कोड)`
const PIN = String.raw`(?:पिन|पीन|pin)(?!\s*(?:कोड|code))`
const CARD = String.raw`(?:सीवीवी|cvv|कार्ड\s*(?:नंबर|नं\.?|की\s*जानकारी|विवरण|डिटेल)|पासवर्ड|पासकोड|नेट\s*बैंकिंग|लॉगिन|खाता\s*(?:नंबर|संख्या))`
const FEE = String.raw`(?:प्रोसेसिंग|रजिस्ट्रेशन|पंजीकरण|कस्टम्स?|रिलीज|एक्टिवेशन|वेरिफिकेशन|ट्रेनिंग|जॉइनिंग|क्लियरेंस|हैंडलिंग)\s*(?:फीस|शुल्क|चार्ज)`

export const HINDI_PATTERNS = {
  'otp-request': [rx(`${OTP}[^।.!?\\n]{0,30}${GIVE}`), rx(`${GIVE}[^।.!?\\n]{0,30}${OTP}`)],
  'upi-pin-request': [rx(`(?:upi|यूपीआई|एटीएम|atm)?\\s*${PIN}[^।.!?\\n]{0,20}${ENTER}`), rx(`${ENTER}[^।.!?\\n]{0,20}${PIN}`)],
  'card-credentials-request': [rx(`${CARD}[^।.!?\\n]{0,30}${ENTER}`), rx(`${ENTER}[^।.!?\\n]{0,30}${CARD}`)],
  'receive-money-pin': [
    rx(String.raw`(?:पाने|प्राप्त\s*करने|मिलने|लेने)\s*के\s*लिए[^।.!?\n]{0,30}${PIN}`),
    rx(String.raw`${PIN}[^।.!?\n]{0,30}(?:पाने|प्राप्त\s*करने|लेने)\s*के\s*लिए`),
  ],
  'upfront-payment': [
    rx(FEE),
    rx(String.raw`सिक्योरिटी\s*डिपॉजिट|अग्रिम\s*(?:भुगतान|राशि)|पहले\s*(?:भुगतान|पैसे|पेमेंट)`),
    rx(String.raw`${AMT}[^।.!?\n]{0,40}(?:जमा\s*कर|भुगतान\s*कर|ट्रांसफर\s*कर)`),
    rx(String.raw`(?:अभी|तुरंत|फौरन)\s*(?:भुगतान|पेमेंट|जमा|पैसे)`),
  ],
  urgency: [rx(String.raw`अभी|तुरंत|फौरन|जल्दी\s*कर|आज\s*ही|आखिरी\s*मौका|अंतिम\s*मौका|देर\s*न\s*कर`)],
  threat: [
    rx(String.raw`(?:बंद|ब्लॉक|ब्लाक|निलंबित|सस्पेंड|डिसकनेक्ट|फ्रीज|रद्द)\s*(?:हो\s*जाएगा|हो\s*जाएगी|कर\s*दिया\s*जाएगा|कर\s*दी\s*जाएगी|किया\s*जाएगा|हो\s*जाएं)`),
    rx(String.raw`गिरफ्तार|गिरफ्तारी|पुलिस\s*केस|केस\s*दर्ज|कानूनी\s*कार्रवाई|जुर्माना|वारंट|जेल|अवैध\s*(?:लेन|गतिविधि)|मनी\s*लॉन्ड्रिंग`),
  ],
  'kyc-pretext': [
    rx(String.raw`केवाईसी`),
    rx(String.raw`(?:खाता|खाते|अकाउंट)\s*(?:का\s*)?(?:वेरिफाई|वेरिफिकेशन|सत्यापन)|वेरिफाई\s*कर`),
    rx(String.raw`(?:आधार|पैन)\s*(?:अपडेट|वेरिफाई)`),
  ],
  prize: [
    rx(String.raw`आपने[^।.!?\n]{0,25}जीत|इनाम|लॉटरी|लकी\s*ड्रॉ`),
    rx(String.raw`बधाई[^।.!?\n]{0,40}(?:जीत|इनाम|₹)`),
  ],
  'bank-impersonation': [rx(String.raw`आपका\s*(?:बैंक\s*)?(?:खाता|अकाउंट)|बैंक\s*(?:अधिकारी|मैनेजर|कर्मचारी|वेरिफिकेशन)|कस्टमर\s*केयर|बैंक\s*से\s*बोल`)],
  'gov-impersonation': [rx(String.raw`पुलिस|साइबर\s*क्राइम|आयकर|कस्टम\s*अधिकारी|न्यायालय|कोर्ट|सीबीआई|नारकोटिक्स|सरकारी\s*अधिकारी`)],
  'remote-access': [rx(String.raw`एनीडेस्क|टीमव्यूअर|स्क्रीन\s*शेयर|रिमोट\s*(?:एक्सेस|सपोर्ट)|ऐप\s*(?:डाउनलोड|इंस्टॉल)\s*कर|(?:यह|इस|ये)\s*ऐप\s*(?:डाउनलोड|इंस्टॉल)`)],
  'guaranteed-returns': [rx(String.raw`गारंटी|पक्का\s*(?:मुनाफा|रिटर्न)|जोखिम\s*(?:रहित|मुक्त)|बिना\s*जोखिम|कोई\s*जोखिम\s*नहीं`)],
  'unrealistic-returns': [rx(String.raw`दोगुना|दुगना|पैसा\s*डबल|\d{2,3}\s*%\s*(?:रोज|प्रतिदिन|हर\s*दिन)`)],
  'job-fee': [rx(String.raw`घर\s*बैठे|नौकरी|जॉब|वर्क\s*फ्रॉम\s*होम|भर्ती|पार्ट\s*टाइम|डेटा\s*एंट्री`)],
  'delivery-scam': [rx(String.raw`पार्सल|कूरियर|पैकेज|डिलीवरी|कस्टम(?!र)`)],
  'refund-scam': [rx(String.raw`रिफंड\s*(?:अटका|रुका|पेंडिंग|लंबित)|रिफंड\s*(?:पाने|लेने)\s*के\s*लिए`)],
  'link-prompt': [rx(String.raw`लिंक\s*(?:पर\s*)?(?:क्लिक|टैप|खोल)|इस\s*लिंक\s*(?:से|पर)|नीचे\s*(?:दिए\s*गए\s*)?लिंक`)],
}

// Extra choices for rules that need a second matching list (the "all" lists in scamPatterns.js).
export const HINDI_ALL = {
  'job-fee': [[rx(FEE), rx(String.raw`सिक्योरिटी\s*डिपॉजिट`)]],
  'delivery-scam': [[rx(String.raw`रुका|अटका|रोक|फेल|विफल|लौटा|वापस\s*भेज|अधूरा|पता|भुगतान|शुल्क|फीस`), rx(AMT)]],
}

// Hindi safety advice such as "इसे किसी के साथ साझा न करें" is removed before looking for requests.
export const HINDI_SAFETY_ADVICE = /[^।.!?\n]*(?:साझा\s*न\s*कर|शेयर\s*न\s*कर|न\s*बता|मत\s*(?:बता|दे|शेयर|साझा)|कभी\s*न\s*(?:बता|दे|शेयर)|किसी\s*को\s*न)[^।.!?\n]*/g

// "₹10,000 लगाइए ... ₹50,000 पाइए": the second amount is at least double the first.
const NUM = String.raw`(\d[\d,]*)`
const CUR = String.raw`(?:₹|रु\.?|rs\.?)\s*`
export const HINDI_INVEST_PATTERNS = [
  rx(String.raw`(?:निवेश|लगा\w*|इन्वेस्ट)[^।.!?\n]{0,40}?${CUR}${NUM}[^।.!?\n]{0,60}?${CUR}${NUM}`),
  rx(String.raw`${CUR}${NUM}[^।.!?\n]{0,25}?(?:लगा\w*|निवेश|इन्वेस्ट)[^।.!?\n]{0,50}?${CUR}${NUM}`),
]

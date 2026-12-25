// The languages in which hints and tips can be shown. The names in English go to the AI, the others to the people.

const LIST = `
  am Amharic አማርኛ, ar Arabic العربية, az Azerbaijani Azərbaycanca, bn Bengali বাংলা, bg Bulgarian Български,
  my Burmese မြန်မာ, zh Chinese 中文, hr Croatian Hrvatski, cs Czech Čeština, nl Dutch Nederlands, fil Filipino Filipino,
  fr French Français, ka Georgian ქართული, de German Deutsch, el Greek Ελληνικά, gu Gujarati ગુજરાતી, ha Hausa Hausa,
  he Hebrew עברית, hi Hindi हिन्दी, hu Hungarian Magyar, id Indonesian Indonesia, it Italian Italiano, ja Japanese 日本語,
  kn Kannada ಕನ್ನಡ, kk Kazakh Қазақша, km Khmer ខ្មែរ, ko Korean 한국어, ms Malay Melayu, ml Malayalam മലയാളം,
  mr Marathi मराठी, ne Nepali नेपाली, fa Persian فارسی, pl Polish Polski, pt Portuguese Português, pa Punjabi ਪੰਜਾਬੀ,
  ro Romanian Română, ru Russian Русский, sr Serbian Српски, si Sinhala සිංහල, es Spanish Español, sw Swahili Kiswahili,
  ta Tamil தமிழ், te Telugu తెలుగు, th Thai ไทย, tr Turkish Türkçe, uk Ukrainian Українська, ur Urdu اردو,
  uz Uzbek Oʻzbekcha, vi Vietnamese Tiếng Việt, yo Yoruba Yorùbá, zu Zulu isiZulu
`

export interface Language {
  code: string
  name: string
  ownName: string
}

export const LANGUAGES: Language[] = LIST.split(",").map((entry) => {
  const [code, name, ...ownName] = entry.trim().split(/\s+/)
  return { code, name, ownName: ownName.join(" ") }
})

export const findLanguage = (code: string | null | undefined) => LANGUAGES.find((language) => language.code === code)

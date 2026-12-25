// Where OpenAI offers its services, from https://developers.openai.com/api/docs/supported-countries on 24 December 2026.
// If people use the app elsewhere, OpenAI can block the whole account. So the AI stays off there.

const WITH_AI = `
  Afghanistan AF, Åland Islands AX, Albania AL, Algeria DZ, Andorra AD, Angola AO, Antigua & Barbuda AG,
  Argentina AR, Armenia AM, Aruba AW, Australia AU, Austria AT, Azerbaijan AZ, Bahamas BS, Bahrain BH,
  Bangladesh BD, Barbados BB, Belgium BE, Belize BZ, Benin BJ, Bermuda BM, Bhutan BT, Bolivia BO,
  Bosnia & Herzegovina BA, Botswana BW, Brazil BR, Brunei BN, Bulgaria BG, Burkina Faso BF, Burundi BI,
  Cambodia KH, Cameroon CM, Canada CA, Cape Verde CV, Cayman Islands KY, Central African Republic CF,
  Chad TD, Chile CL, Colombia CO, Comoros KM, Congo (Brazzaville) CG, Congo (Kinshasa) CD, Costa Rica CR,
  Côte d’Ivoire CI, Croatia HR, Cyprus CY, Czechia CZ, Denmark DK, Djibouti DJ, Dominica DM,
  Dominican Republic DO, Ecuador EC, Egypt EG, El Salvador SV, Equatorial Guinea GQ, Eritrea ER, Estonia EE,
  Eswatini SZ, Ethiopia ET, Faroe Islands FO, Fiji FJ, Finland FI, France FR, French Guiana GF,
  French Polynesia PF, French Southern Territories TF, Gabon GA, Gambia GM, Georgia GE, Germany DE, Ghana GH,
  Greece GR, Greenland GL, Grenada GD, Guadeloupe GP, Guatemala GT, Guinea GN, Guinea-Bissau GW, Guyana GY,
  Haiti HT, Honduras HN, Hungary HU, Iceland IS, India IN, Indonesia ID, Iraq IQ, Ireland IE, Israel IL,
  Italy IT, Jamaica JM, Japan JP, Jordan JO, Kazakhstan KZ, Kenya KE, Kiribati KI, Kuwait KW, Kyrgyzstan KG,
  Laos LA, Latvia LV, Lebanon LB, Lesotho LS, Liberia LR, Libya LY, Liechtenstein LI, Lithuania LT,
  Luxembourg LU, Madagascar MG, Malawi MW, Malaysia MY, Maldives MV, Mali ML, Malta MT, Marshall Islands MH,
  Martinique MQ, Mauritania MR, Mauritius MU, Mayotte YT, Mexico MX, Micronesia FM, Moldova MD, Monaco MC,
  Mongolia MN, Montenegro ME, Morocco MA, Mozambique MZ, Myanmar MM, Namibia NA, Nauru NR, Nepal NP,
  Netherlands NL, New Caledonia NC, New Zealand NZ, Nicaragua NI, Niger NE, Nigeria NG, North Macedonia MK,
  Norway NO, Oman OM, Pakistan PK, Palau PW, Palestine PS, Panama PA, Papua New Guinea PG, Paraguay PY,
  Peru PE, Philippines PH, Poland PL, Portugal PT, Qatar QA, Réunion RE, Romania RO, Rwanda RW, Samoa WS,
  San Marino SM, São Tomé & Príncipe ST, Saudi Arabia SA, Senegal SN, Serbia RS, Seychelles SC,
  Sierra Leone SL, Singapore SG, Slovakia SK, Slovenia SI, Solomon Islands SB, Somalia SO, South Africa ZA,
  South Korea KR, South Sudan SS, Spain ES, Sri Lanka LK, St. Barthélemy BL, St. Helena SH,
  St. Kitts & Nevis KN, St. Lucia LC, St. Martin MF, St. Pierre & Miquelon PM, St. Vincent & Grenadines VC,
  Sudan SD, Suriname SR, Svalbard & Jan Mayen SJ, Sweden SE, Switzerland CH, Taiwan TW, Tajikistan TJ,
  Tanzania TZ, Thailand TH, Timor-Leste TL, Togo TG, Tonga TO, Trinidad & Tobago TT, Tunisia TN, Türkiye TR,
  Turkmenistan TM, Tuvalu TV, Uganda UG, Ukraine UA, United Arab Emirates AE, United Kingdom GB,
  United States US, Uruguay UY, Uzbekistan UZ, Vanuatu VU, Vatican City VA, Vietnam VN, Wallis & Futuna WF,
  Yemen YE, Zambia ZM, Zimbabwe ZW
`

const WITHOUT_AI = `
  American Samoa AS, Anguilla AI, Antarctica AQ, Belarus BY, Bouvet Island BV,
  British Indian Ocean Territory IO, British Virgin Islands VG, Caribbean Netherlands BQ, China CN,
  Christmas Island CX, Cocos (Keeling) Islands CC, Cook Islands CK, Cuba CU, Curaçao CW, Falkland Islands FK,
  Gibraltar GI, Guam GU, Guernsey GG, Heard & McDonald Islands HM, Hong Kong HK, Iran IR, Isle of Man IM,
  Jersey JE, Kosovo XK, Macao MO, Montserrat MS, Niue NU, Norfolk Island NF, North Korea KP,
  Northern Mariana Islands MP, Pitcairn Islands PN, Puerto Rico PR, Russia RU, Sint Maarten SX,
  South Georgia & South Sandwich Islands GS, Syria SY, Tokelau TK, Turks & Caicos Islands TC,
  U.S. Outlying Islands UM, U.S. Virgin Islands VI, Venezuela VE, Western Sahara EH
`

export interface Country {
  code: string
  name: string
}

const read = (list: string): Country[] =>
  list
    .split(",")
    .map((entry) => entry.trim())
    .map((entry) => ({ code: entry.slice(-2), name: entry.slice(0, -3).replace(/\s+/g, " ") }))

const allowed = read(WITH_AI)

export const COUNTRIES = [...allowed, ...read(WITHOUT_AI)].sort((a, b) => a.name.localeCompare(b.name, "en"))

export const isCountry = (code: string) => COUNTRIES.some((country) => country.code === code)
export const hasAI = (code: string | null) => allowed.some((country) => country.code === code)

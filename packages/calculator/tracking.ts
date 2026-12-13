import areas from '../postal-data/areas.json'

export type S10Service =
  'registered' | 'trackedLetter' | 'ems' | 'parcel' | 'insured' | 'untracked' | 'other'

export type ParsedTracking = {
  code: string
  format: 's10' | 'generic'
  validCheckDigit?: boolean
  service?: S10Service
  origin?: string
}

const s10Weights = [8, 6, 4, 2, 3, 5, 9, 7]

export function s10CheckDigit(serial8: string): number {
  let sum = 0
  for (let i = 0; i < 8; i++) sum += Number(serial8[i]) * s10Weights[i]
  const rem = 11 - (sum % 11)
  return rem === 10 ? 0 : rem === 11 ? 5 : rem
}

export function classifyS10Prefix(prefix: string): S10Service {
  const first = prefix[0]
  if (first === 'R') return 'registered'
  if (first === 'L') return 'trackedLetter'
  if (first === 'E') return 'ems'
  if (first === 'C') return 'parcel'
  if (first === 'V') return 'insured'
  if (first === 'U') return 'untracked'
  return 'other'
}

export function parseTracking(raw: string): ParsedTracking | null {
  const code = raw.replace(/[\s-]+/g, '').toUpperCase()
  if (code.length < 6) return null
  const match = /^([A-Z]{2})(\d{8})(\d)([A-Z]{2})$/.exec(code)
  if (!match) return { code, format: 'generic' }
  const [, prefix, serial, check, country] = match
  const origin = Object.hasOwn(areas, country) ? country : undefined
  return {
    code,
    format: 's10',
    validCheckDigit: s10CheckDigit(serial) === Number(check),
    service: classifyS10Prefix(prefix),
    origin,
  }
}

export type TrackingPortal = {
  code: string
  operator: string
  url: string
}

// Verified official operator tracking pages (HTTP 200 checked or official operator entry).
export const trackingPortals: TrackingPortal[] = [
  {
    code: 'JP',
    operator: '日本郵便 Japan Post',
    url: 'https://trackings.post.japanpost.jp/services/srv/search/input',
  },
  { code: 'CN', operator: '中国邮政 China Post', url: 'https://yjcx.chinapost.com.cn/' },
  {
    code: 'TW',
    operator: '中華郵政 Chunghwa Post',
    url: 'https://postserv.post.gov.tw/pstmail/main_mail.html',
  },
  {
    code: 'HK',
    operator: '香港郵政 Hongkong Post',
    url: 'https://webapp.hongkongpost.hk/en/mail_tracking/index.html',
  },
  {
    code: 'MO',
    operator: '澳門郵政 CTT',
    url: 'https://www.ctt.gov.mo/MacauPost/Contents/MailTrack.aspx?lang=en',
  },
  { code: 'US', operator: 'USPS', url: 'https://tools.usps.com/tracking/' },
  { code: 'GB', operator: 'Royal Mail', url: 'https://www.royalmail.com/track-your-item' },
  {
    code: 'DE',
    operator: 'Deutsche Post',
    url: 'https://www.deutschepost.de/de/s/sendungsverfolgung.html',
  },
  { code: 'FR', operator: 'La Poste', url: 'https://www.laposte.fr/outils/suivre-vos-envois' },
  { code: 'IT', operator: 'Poste Italiane', url: 'https://www.poste.it/cerca/index.html' },
  {
    code: 'ES',
    operator: 'Correos',
    url: 'https://www.correos.es/en/en/private/home/locate-any-delivery',
  },
  { code: 'NL', operator: 'PostNL', url: 'https://jouw.postnl.nl/track-and-trace/' },
  {
    code: 'CH',
    operator: 'Swiss Post',
    url: 'https://www.post.ch/en/receiving-mail/track-consignments',
  },
  { code: 'AT', operator: 'Österreichische Post', url: 'https://www.post.at/v2/tnt/en/track-and-trace' },
  { code: 'BE', operator: 'bpost', url: 'https://track.bpost.cloud/btr/web/' },
  {
    code: 'SE',
    operator: 'PostNord Sverige',
    url: 'https://www.postnord.se/en/our-tools/track-and-trace',
  },
  { code: 'NO', operator: 'Posten', url: 'https://sporing.posten.no/sporing/' },
  { code: 'FI', operator: 'Posti', url: 'https://www.posti.fi/en/tracking' },
  { code: 'DK', operator: 'dao', url: 'https://send.dao.as/' },
  {
    code: 'PT',
    operator: 'CTT',
    url: 'https://www.ctt.pt/feapl_2/app/open/objectSearch/objectSearch.jspx',
  },
  { code: 'PL', operator: 'Poczta Polska', url: 'https://emonitoring.poczta-polska.pl/' },
  { code: 'CZ', operator: 'Česká pošta', url: 'https://www.postaonline.cz/en/trackandtrace' },
  { code: 'IE', operator: 'An Post', url: 'https://www.anpost.com/Post-Parcels/Track/Search' },
  { code: 'GR', operator: 'ELTA Hellenic Post', url: 'https://itemsearch.elta.gr/en-GB/' },
  { code: 'AU', operator: 'Australia Post', url: 'https://auspost.com.au/mypost/track/' },
  { code: 'NZ', operator: 'NZ Post', url: 'https://www.nzpost.co.nz/tools/tracking' },
  {
    code: 'CA',
    operator: 'Canada Post',
    url: 'https://www.canadapost-postescanada.ca/track-reperage/en',
  },
  {
    code: 'KR',
    operator: 'Korea Post 우체국',
    url: 'https://service.epost.go.kr/iservice/usr/trace/usrtrc001k01.jsp',
  },
  { code: 'SG', operator: 'SingPost', url: 'https://www.singpost.com/track-items' },
  { code: 'TH', operator: 'Thailand Post', url: 'https://track.thailandpost.co.th/' },
  {
    code: 'MY',
    operator: 'Pos Malaysia',
    url: 'https://tracking.pos.com.my/postal-services/quick-access/?track-trace',
  },
  { code: 'IN', operator: 'India Post', url: 'https://www.indiapost.gov.in/' },
  { code: 'BR', operator: 'Correios', url: 'https://rastreamento.correios.com.br/app/index.php' },
]

export const trackingByCode = new Map(trackingPortals.map((p) => [p.code, p]))

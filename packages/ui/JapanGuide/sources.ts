// Operational instructions only. The live calculator owns prices and route applicability.
// Source locators are for reproducing the checks, not for display as instructions.
// The 148 × 100 mm example fits Art. 16's exact ratio, not just the rounded public summary.
export const verified = {
  operator: '日本郵便',
  origin: 'JP',
  service: '通常郵便物・郵便葉書・航空扱い（特殊取扱なし）',
  checked: '2026-12-13',
  review: 'reviewed',
  validFrom: null,
  validUntil: null,
} as const

const jp = 'https://www.post.japanpost.jp/'
const international = jp + 'service/send/oversea/'
export const actions = {
  availability: {
    url: international + 'information/overview_en.html',
    locator: 'How to read the table; Destination → Letter-post → Air; recheck per address and date.',
  },
  find: {
    url: jp + 'service/search/office/',
    locator: '郵便局・ATM・ポストをさがす: 住所・営業時間・取集予定時刻、ゆうゆう窓口（土日・休日など）',
  },
  goods: {
    url: international + 'use/howto/',
    locator: 'ご利用の流れ: contents restrictions and Step 3, electronic label for goods.',
  },
} as const

export const references = {
  sizes: {
    url: international + 'list/mail/postcard.html',
    locator: 'はがき: size, service class, options.',
  },
  layout: {
    url: jp + 'int/ems/greeting/howto/address.html',
    locator: 'あて名の書き方: はがき, left message/right address, From / To.',
  },
  rule: {
    url: jp + 'assets/docs/about/disclosure/yakkan/3-1.pdf#page=9',
    locator:
      '国際郵便約款 Arts. 13–14 (addresses, airmail mark), 16 (dimensions), 22–24 (bare picture postcards), 42 (stamp placement), 52 (postboxes, exceptions).',
  },
  label: {
    url: jp + 'question/oversea/153.html',
    locator: '対象となる郵便種別は何ですか: correspondence vs. potentially dutiable goods.',
  },
  physical: { url: jp + 'enjoy/culture/stamp/', locator: '切手: post-office and online sales.' },
  prepaid: {
    url: international + 'list/mail/int_postcard.html',
    locator: '国際郵便はがき: discontinued prepaid card top-up, not a tariff for new cards.',
  },
  pay: {
    url: jp + 'service/life/purchase/cashless/',
    locator:
      '利用対象 / ご利用いただける決済ブランド: stamps, card networks, Suica and 簡易郵便局 exceptions. No blanket confirmation for foreign cards.',
  },
  online: {
    url: 'https://shop.post.japanpost.jp/shop/pages/faq.aspx',
    locator:
      '郵便切手類の購入で利用できるクレジットカード: foreign cards excluded online. Do not apply this restriction to counters.',
  },
  point: {
    url: international + 'use/howto/students/intl_student/',
    locator:
      '指さし会話: visual support. Our top-up phrase is original; no guarantee of spoken English.',
  },
  box: {
    url: jp + 'notification/pressrelease/2021/00_honsha/1018_01_02.pdf#page=1',
    locator: '別紙: red postbox, example thickness slots only; never assign a universal side.',
  },
  collection: {
    url: jp + 'send/domestic/attention/',
    locator: 'ご利用上のご注意: physical last collection only. Domestic transit estimates do not apply.',
  },
} as const

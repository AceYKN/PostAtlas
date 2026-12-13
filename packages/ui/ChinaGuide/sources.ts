import guide from '../../postal-data/CN-guide.json' with { type: 'json' }

// Procedures, never price or evidence of live acceptance. Reconfirm each service locally.
export const verified = {
  operator: '中国邮政',
  origin: 'CN',
  service: '境内印刷品、平常信函与明信片',
  checked: '2026-12-13',
  review: 'reviewed',
  validFrom: null,
  validUntil: null,
} as const

export const actions = {
  find: {
    url: 'https://iframe.chinapost.com.cn/jsp/type/institutionalsite/SiteSearchJTApi.jsp?community=ChinaPostJT',
    locator: '邮政网点查询 → 省市县、地址、电话、营业时间. No branch-specific services inferred.',
  },
  shop: {
    url: 'https://jiyou.11185.cn/',
    locator:
      '中国邮政集邮网厅, official entry redirects to mall.11185.cn/web/jyIndex?businessId=JY. No assumptions about stock, checkout or overseas delivery.',
  },
} as const

export const references = {
  sales: {
    url: 'https://www.chinapost.com.cn/cn/report/2112/319542-1.html',
    locator:
      '中国邮政集团有限公司关于《庚申年》邮票图案等的声明，末段「广大消费者购买邮票邮品」：集邮网厅、邮政网点。',
  },
  law: {
    url: guide.terms,
    locator:
      '中华人民共和国邮政法 §§15,23–25,41,44,84: scope, names & addresses, restrictions, inspection, stamps, invalid postage, ordinary and accountable mail.',
  },
  service: {
    url: 'https://www.chinapost.com.cn/cn/report/2107/2960-1.html',
    locator:
      '邮政普遍服务管理办法（试行）§§25,29–30,34–36. QR payment is conditional. Foreign-card acceptance, English service and specific payment networks are unverified.',
  },
  standard: {
    url: 'https://www.chinapost.com.cn/cn/report/1813/134227-1.htm',
    locator:
      '邮政普遍服务标准 §§6.1–2,7.1: opening hours, postbox collections, branch vs box and inspection. No blanket approval for international posting.',
  },
  format: {
    url: 'https://www.spb.gov.cn/gjyzj/c100009/c100012/202411/2d0b117547164fe5ba55d3b1957ea2cc/files/GBT%2022657.2-2011%20%E9%82%AE%E4%BB%B6%E5%B0%81%E9%9D%A2%E4%B9%A6%E5%86%99%E8%A7%84%E8%8C%83%20%20%E7%AC%AC2%E9%83%A8%E5%88%86%EF%BC%9A%E5%9B%BD%E9%99%85.pdf#page=9',
    locator:
      '国家邮政局 GB/T 22657.2—2011 §§5.2–5.4,6.1, example A.2: languages, colour, return address, recipient and postage placement.',
  },
  rules: {
    url: 'https://www.upu.int/UPU/media/upu/files/aboutUpu/acts/06-manualsInThreeVolumes/actInThreeVolumesConventionManual202606_En.pdf#page=141',
    locator:
      'UPU Convention Manual (June 2026), Arts. 17-106 §3.1 (PDF p136), 17-107 §§3.1–3.5 (PDF pp140–141): address half, stamp and uncased postcard.',
  },
} as const

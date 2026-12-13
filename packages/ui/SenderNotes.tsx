import { ArrowUpRight } from 'lucide-react'
import type { Kind } from '../calculator'
import type { Locale } from '../i18n'
import { words } from './StarterGuide/copy'

type Props = {
  lang: Locale
  from: string
  to: string
  kind: Kind
  suspended: boolean
}

function line(cn: string, tw: string, en: string, ja: string, de: string): Record<Locale, string> {
  return { 'zh-CN': cn, 'zh-TW': tw, en, ja, de }
}

const copy = {
  jpLetterTitle: line(
    '日本信件与国内交寄提示',
    '日本信件與國內交寄提示',
    'Letters and domestic posting in Japan',
    '日本国内・手紙の差し出しメモ',
    'Briefe und Inlandsversand in Japan',
  ),
  jpDomestic: line(
    '日本国内明信片与信封上有 7 位红色郵便番号框，请按框填写收件人邮编；寄往国外时不要把外国邮编填进这 7 个红框，横向书写收件地址并注明 AIR MAIL。定形普通信厚度上限为 10 mm，较厚或超尺寸信件（定形外）请带到郵便窓口称重。',
    '日本國內明信片與信封上有 7 碼紅色郵便番号框，請按框填寫收件人郵編；寄往國外時不要把外國郵編填進這 7 個紅框，橫向書寫收件地址並註明 AIR MAIL。定形普通信厚度上限為 10 mm，較厚或超尺寸信件（定形外）請帶到郵便窓口秤重。',
    'Japanese envelopes and postcards print 7 red postcode boxes for domestic postal codes—fill them for domestic Japan mail, and leave them unused when writing an overseas horizontal address marked AIR MAIL. Domestic standard letters (定形郵便) must stay within 10 mm thickness; bring thicker or oversized letters (定形外) to a 郵便窓口 counter to weigh.',
    '日本国内向けのはがき・封筒の7桁の赤枠は国内郵便番号用です。海外宛てでは使わず横書きで宛名と AIR MAIL を書きます。定形郵便の厚さは 10 mm 以内。厚い・大きい手紙（定形外）は郵便窓口で計量します。',
    'Die 7 roten Kästchen sind nur für japanische Postleitzahlen gedacht; bei Auslandspost quer adressieren und AIR MAIL vermerken. Standardbriefe (定形郵便) dürfen bis 10 mm dick sein; dickere oder größere Briefe (定形外) am 郵便窓口 wiegen lassen.',
  ),
  jpKonbini: line(
    '邮友经验：日本邮局窗口多在工作日 17:00 关门、周末休息。下班后或周末可在 Lawson、7-Eleven、FamilyMart 收银台买常用面值切手（多仅收现金）；不少 Lawson 店内或门口就有红色邮筒。想要特色纪念邮票或地方风景戳（風景印），仍需在营业时间前往邮局窗口，递件前先向柜员说明需要風景印。',
    '郵友經驗：日本郵局窗口多在平日 17:00 關門、週末休息。下班後或週末可在 Lawson、7-Eleven、FamilyMart 收銀台買常用面額切手（多僅收現金）；不少 Lawson 店內或門口就有紅色郵筒。想要特色紀念郵票或地方風景戳（風景印），仍需在營業時間前往郵局窗口，遞件前先向櫃員說明需要風景印。',
    'Travellers note that standard post office counters close around 17:00 on weekdays and on weekends. After hours, Lawson, 7-Eleven and FamilyMart counters carry standard stamps (usually cash-only), and many Lawson stores have a red postbox on site. For commemorative stamps or a local pictorial postmark (風景印), visit a staffed post office counter and ask before the stamp is cancelled.',
    '利用者の体験：郵便窓口が閉まる夕方以降や土日は、ローソン・セブン・ファミマのレジで定番切手（現金払いが一般的）を購入でき、ローソンには店内や店頭に赤いポストがある店舗も多くあります。記念切手や風景印を希望する場合は営業時間内に郵便窓口へ行き、押印前に伝えてください。',
    'Erfahrungsbericht: Nach 17 Uhr oder am Wochenende verkaufen Lawson, 7-Eleven und FamilyMart gängige Marken (meist nur bar); bei Lawson steht oft direkt ein roter Briefkasten. Für Sondermarken oder einen Motivstempel (風景印) während der Öffnungszeiten am Postschalter vor dem Abstempeln fragen.',
  ),
  jpKonbiniLink: line(
    '日本便利店买邮票经验',
    '日本便利商店買郵票經驗',
    'Konbini stamp thread',
    'コンビニでの切手購入体験',
    'Beitrag zu Konbini-Briefmarken',
  ),
  jpFukeiinLink: line(
    '东京风景印（風景印）收集经验',
    '東京風景印（風景印）收集經驗',
    'Scenic postmark (風景印) thread',
    '風景印の体験談',
    'Beitrag zu Motivstempeln (風景印)',
  ),
  cnExperience: line(
    '邮友经验：初次寄明信片或平信常踩的四个坑——（1）别走错进「中国邮政储蓄银行」，认准「中国邮政」营业厅；（2）寄国外务必在地址末行加注中文国名（如「日本 JAPAN」）并提醒柜员贴航空标签，避免被误分水陆路；（3）街边绿邮筒不会盖纪念戳或风景戳，想留清晰邮戳应直接带到人工柜台礼貌请柜员手工销票；（4）普通国际明信片和平信无追踪，跨国平邮常需数周，切勿使用网购来路不明的低价打折邮票。',
    '郵友經驗：初次寄明信片或平信常踩的四個坑——（1）別走錯進「中國郵政儲蓄銀行」，認準「中國郵政」營業廳；（2）寄國外務必在地址末行加註中文國名（如「日本 JAPAN」）並提醒櫃員貼航空標籤，避免被誤分水陸路；（3）街邊綠郵筒不會蓋紀念戳或風景戳，想留清晰郵戳應直接帶到人工櫃檯禮貌請櫃員手工銷票；（4）普通國際明信片和平信無追蹤，跨國平郵常需數週，切勿使用網購來路不明的低價打折郵票。',
    'Sender accounts highlight four common beginner traps in China: (1) go to a China Post office, not a Postal Savings Bank branch; (2) write the destination country in both Chinese and English/French and confirm the airmail mark at the counter so it is not routed by surface; (3) street green postboxes never apply scenic or hand-cancelled postmarks—hand cards to a counter clerk instead; (4) ordinary international mail is untracked and takes weeks, and heavily discounted unverified online stamps risk counterfeit seizure.',
    '利用者の体験：中国本土で初めて出す際の注意点——（1）銀行窓口の「中国郵政儲蓄銀行」ではなく「中国郵政」の郵便局へ；（2）国際郵便は中国語と英語で国名を併記し窓口で航空便を確認；（3）路上の緑ポストでは風景印や手押し消印は押されないため窓口で依頼；（4）普通国際郵便は追跡なし・数週間かかることがあり、出所不明の格安切手は避けてください。',
    'Erfahrungsbericht: Vier typische Anfängerfallen in China: (1) eine China-Post-Filiale statt einer Postal-Savings-Bank aufsuchen; (2) das Zielland auf Chinesisch und Englisch angeben und Luftpost am Schalter bestätigen; (3) Straßenbriefkästen geben keinen Hand- oder Motivstempel; (4) einfache Auslandspost hat keine Verfolgung und dauert oft Wochen—keine zweifelhaften Rabattmarken aus dem Internet verwenden.',
  ),
}

export default function SenderNotes({ lang, from, to, kind, suspended }: Props) {
  if (suspended) return null
  if (from === 'JP') {
    const showLetterBox = to === 'JP' || kind === 'letter'
    return (
      <div className="sender-notes">
        {showLetterBox && (
          <section className="jp-extra">
            <h3>{copy.jpLetterTitle[lang]}</h3>
            <p>{copy.jpDomestic[lang]}</p>
          </section>
        )}
        <aside className="sender-note" aria-label={words.community[lang]}>
          <p>{copy.jpKonbini[lang]}</p>
          <div className="sources">
            <a
              href="https://www.reddit.com/r/JapanTravelTips/comments/1lgu955/where_to_find_stamp_for_postcard/"
              target="_blank"
              rel="noreferrer"
            >
              {words.community[lang]} · {copy.jpKonbiniLink[lang]}
              <ArrowUpRight size={15} aria-hidden />
            </a>
            <a
              href="https://www.reddit.com/r/Tokyo/comments/1x3we1m/anyone_else_love_collecting_%E9%A2%A8%E6%99%AF%E5%8D%B0_fukeiin_around/"
              target="_blank"
              rel="noreferrer"
            >
              {words.community[lang]} · {copy.jpFukeiinLink[lang]}
              <ArrowUpRight size={15} aria-hidden />
            </a>
          </div>
        </aside>
      </div>
    )
  }
  if (from === 'CN' && kind !== 'printed') {
    return (
      <aside className="sender-note" aria-label={words.community[lang]}>
        <a
          href="https://chariri.moe/archives/2041/send-a-mail-and-postcrossing/"
          target="_blank"
          rel="noreferrer"
        >
          {words.community[lang]} · chariri.moe
          <ArrowUpRight size={15} aria-hidden />
        </a>
        <p>{copy.cnExperience[lang]}</p>
      </aside>
    )
  }
  return null
}

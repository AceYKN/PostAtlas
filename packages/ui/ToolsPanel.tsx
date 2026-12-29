import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Check, Download, LocateFixed, MapPin, Plus, Trash2, Upload } from 'lucide-react'
import { operators, type Kind } from '../calculator'
import type { ReactNode } from 'react'
import { majorAmount, minorFactor, tariffAmount, toMinor } from '../calculator/money'
import { commonDenominations, solveStamps, type StampStock } from '../calculator/stamps'
import type { Locale } from '../i18n'
import { region } from './AreaPicker'

function line(cn: string, tw: string, en: string, ja: string, de: string): Record<Locale, string> {
  return { 'zh-CN': cn, 'zh-TW': tw, en, ja, de }
}

const copy = {
  stampTitle: line(
    '邮票补差与库存配票',
    '郵票補差與庫存配票',
    'Stamp top-up & stock matcher',
    '切手の差額計算・手持ち組合せ',
    'Briefmarken-Rechner & Bestand',
  ),
  useQuote: line(
    '填入当前路线邮资',
    '填入目前路線郵資',
    'Use current quote',
    '現在の料金を反映',
    'Aktuelles Porto übernehmen',
  ),
  target: line('应付邮资', '應付郵資', 'Required postage', '必要料金', 'Erforderliches Porto'),
  affixed: line(
    '已贴邮票 / 邮资片面值',
    '已貼郵票 / 郵資片面額',
    'Already affixed / prepaid value',
    '貼付済み・印刷済み額面',
    'Bereits frankierter Wert',
  ),
  needMore: line('还需补足', '還需補足', 'Still needed', '不足額', 'Noch fehlend'),
  covered: line(
    '邮资已足，可直接交寄',
    '郵資已足，可直接交寄',
    'Postage covered',
    '料金は足りています',
    'Porto vollständig gedeckt',
  ),
  overpaid: line(
    '多贴（多贴仍有效）',
    '多貼（多貼仍有效）',
    'Overpaid (valid to post)',
    '超過（そのまま差出可）',
    'Überfrankiert (gültig)',
  ),
  stockSummary: line(
    '我的邮票库存配票',
    '我的郵票庫存配票',
    'Match from my stamp stock',
    '手持ち切手から自動組合せ',
    'Aus eigenem Markenbestand kombinieren',
  ),
  denomination: line('面值', '面額', 'Face value', '額面', 'Wert'),
  qty: line('张数', '張數', 'Qty', '枚数', 'Anzahl'),
  add: line('添加', '新增', 'Add', '追加', 'Hinzufügen'),
  loadPreset: line(
    '载入常见面值',
    '載入常見面額',
    'Load common values',
    '定番額面を追加',
    'Gängige Werte laden',
  ),
  exactMatch: line('正好凑齐', '正好湊齊', 'Exact match', 'ぴったり一致', 'Passgenau'),
  overpayMatch: line(
    '最小超额方案',
    '最小超額方案',
    'Smallest overpay combination',
    '最小超過の組合せ',
    'Geringste Überfrankierung',
  ),
  shortStock: line(
    '库存总额不足，还差',
    '庫存總額不足，還差',
    'Stock short by',
    '手持ち合計が不足：残り',
    'Bestand reicht nicht, es fehlen',
  ),
  jpSize: line(
    '方封或贺卡？按实际信封尺寸计价',
    '方封或賀卡？按實際信封尺寸計價',
    'Square envelope or greeting card? Check your dimensions',
    '正方形の封筒・グリーティングカードの寸法を確認',
    'Quadratischer Umschlag oder Grußkarte? Maße prüfen',
  ),
  jpOrdinary: line(
    '未填尺寸时，50 g 以内按定形信封计算。仅适用矩形纸质信封（含正方形）。',
    '未填尺寸時，50 g 以內按定形信封計算。僅適用矩形紙質信封（含正方形）。',
    'Without measurements, letters up to 50 g assume standard size. Rectangular paper envelopes only, including squares.',
    '未入力の場合は50 gまで定形扱いです。紙の長方形（正方形を含む）の封筒が対象です。',
    'Ohne Maße gilt bis 50 g das Standardformat. Nur rechteckige Papierumschläge, auch quadratische.',
  ),
  jpGreeting: line(
    '只装贺卡，已封口，并在封面注明 Greeting Card 或交寄时向柜员说明。航空函件含信封 ≤25 g 才享贺卡价；超过后按普通信件尺寸计费。',
    '只裝賀卡，已封口，並在封面註明 Greeting Card 或交寄時向櫃員說明。航空函件含信封 ≤25 g 才享賀卡價；超過後按普通信件尺寸計費。',
    'Only a greeting card, sealed and marked “Greeting Card” or declared at the counter. Airmail up to 25 g including the envelope. Above 25 g, ordinary letter sizes apply.',
    '慶弔カードのみを密封し、Greeting Card と表示するか窓口で申し出ます。封筒込み25 gまでは航空扱い。超える場合は通常の書状の寸法で計算します。',
    'Nur Grußkarte, verschlossen und mit „Greeting Card“ markiert oder am Schalter angegeben. Luftpost bis 25 g inkl. Umschlag, darüber gilt das normale Briefformat.',
  ),
  sizeTitle: line(
    '尺寸、厚度与内容物自检',
    '尺寸、厚度與內容物自檢',
    'Size, thickness & contents check',
    'サイズ・厚さ・内容物チェック',
    'Format-, Dicken- & Inhaltsprüfung',
  ),
  length: line('长度 (mm)', '長度 (mm)', 'Length (mm)', '長さ (mm)', 'Länge (mm)'),
  width: line('宽度 (mm)', '寬度 (mm)', 'Width (mm)', '幅 (mm)', 'Breite (mm)'),
  thickness: line('厚度 (mm)', '厚度 (mm)', 'Thickness (mm)', '厚さ (mm)', 'Dicke (mm)'),
  rigid: line(
    '硬质 / 不可弯曲 / 带蜡封或凹凸装饰',
    '硬質 / 不可彎曲 / 帶蠟封或立體裝飾',
    'Rigid, non-bendable, wax seal or raised decor',
    '硬質・折り曲げ不可・シーリングワックス等あり',
    'Starr, nicht biegbar, Siegelwachs oder Deko',
  ),
  goods: line(
    '夹带非纸质物品（贴纸、徽章、钥匙扣、零食等）',
    '夾帶非紙本物品（貼紙、徽章、鑰匙圈、零食等）',
    'Encloses non-paper items (stickers, pin, keychain, snacks)',
    '紙以外の物品を同封（シール・ピン・お菓子等）',
    'Enthält Waren (Sticker, Pin, Schlüsselanhänger usw.)',
  ),
  sizeOk: line(
    '符合标准长方形函件基本比例与最小尺寸（仍须核对寄出地具体档位上限）。',
    '符合標準長方形函件基本比例與最小尺寸（仍須核對寄出地具體檔位上限）。',
    'Fits standard rectangular minimum size and 1.4× aspect ratio (check your origin’s tier limits).',
    '標準長方形の最小サイズと 1.4 倍比率を満たしています（各国の区分上限も確認）。',
    'Erfüllt Mindestmaß und 1,4×-Seitenverhältnis (Tarifgrenzen des Absendelands prüfen).',
  ),
  tooSmall: line(
    '小于国际通用最小尺寸 140 × 90 mm，容易在分拣机中丢失或拒收。',
    '小於國際通用最小尺寸 140 × 90 mm，容易在分揀機中遺失或拒收。',
    'Smaller than the UPU 140 × 90 mm minimum—risk of rejection or loss in sorting.',
    '国際最小サイズ 140 × 90 mm 未満です。仕分け機で紛失・引受不可になる恐れがあります。',
    'Unter dem UPU-Mindestmaß von 140 × 90 mm – Gefahr von Rückweisung oder Verlust.',
  ),
  badRatio: line(
    '长宽比不足 1.4 倍（例如方形卡片）。德国、日本、澳门及多国标准明信片/机选平信要求长 ≥ 1.4 × 宽，常需按信件或异形附加费交柜台。',
    '長寬比不足 1.4 倍（例如方形卡片）。德國、日本、澳門及多國標準明信片/機選平信要求長 ≥ 1.4 × 寬，常需按信件或異形附加費交櫃檯。',
    'Length is less than 1.4× width (e.g. square card). Many operators (DE, JP, MO, US) treat this as non-standard or non-machinable—confirm at a counter.',
    '縦横比が 1.4 倍未満（正方形カードなど）です。規格外や追加料金になる国が多いため窓口で確認してください。',
    'Länge kleiner als 1,4 × Breite (z. B. quadratisch). Oft nicht maschinenfähig oder anderer Tarif – am Schalter prüfen.',
  ),
  thick5: line(
    '厚度超过 5 mm：超出德、英、奥、瑞、挪等国标准平信上限，须升级为大信件或中号档。',
    '厚度超過 5 mm：超出德、英、奧、瑞、挪等國標準平信上限，須升級為大信件或中號檔。',
    'Over 5 mm thick: exceeds standard letter limits in DE, GB, AT, CH and NO—use a larger letter tier.',
    '厚さ 5 mm 超：独・英・墺・瑞・諾などの標準封書上限を超えます。上位区分を確認してください。',
    'Über 5 mm dick: Überschreitet das Standardbrief-Limit in DE, GB, AT, CH und NO – nächsthöheres Format wählen.',
  ),
  thick10: line(
    '厚度超过 10 mm：超出日本定形邮便与德国 Kompaktbrief 上限，请带到柜台核价。',
    '厚度超過 10 mm：超出日本定形郵便與德國 Kompaktbrief 上限，請帶到櫃檯核價。',
    'Over 10 mm thick: exceeds Japan standard letter and German Kompaktbrief limits—weigh and price at a counter.',
    '厚さ 10 mm 超：日本の定形郵便やドイツ Kompaktbrief の上限を超えます。窓口で確認してください。',
    'Über 10 mm dick: Überschreitet Japan Standard und DE Kompaktbrief – am Schalter wiegen lassen.',
  ),
  thick20: line(
    '厚度超过 20 mm：超出多国大型信件上限，通常须按厚信件、小包或包裹交柜台办理。',
    '厚度超過 20 mm：超出多國大型信件上限，通常須按厚信件、小包或包裹交櫃檯辦理。',
    'Over 20 mm thick: exceeds most large-letter tiers—ask the counter about maxiletter, packet or parcel rates.',
    '厚さ 20 mm 超：多くの国の大型定形外上限を超えます。窓口で小形包装物や小包を確認してください。',
    'Über 20 mm dick: Überschreitet die meisten Großbrief-Grenzen – am Schalter nach Maxibrief oder Päckchen fragen.',
  ),
  rigidWarn: line(
    '硬质、不可弯曲或带蜡封/凸起装饰的邮件不能直接过高速分拣机，请交人工柜台并询问异形附加费（如美国 Non-machinable）。',
    '硬質、不可彎曲或帶蠟封/凸起裝飾的郵件不能直接過高速分揀機，請交人工櫃檯並詢問異形附加費（如美國 Non-machinable）。',
    'Rigid, non-bendable, wax-sealed or uneven mail can jam sorting machines—hand it to a counter and ask about non-machinable surcharges.',
    '硬質・折り曲げ不可・ワックスシール付きの郵便物は機械仕分けで破損する恐れがあります。窓口で規格外料金を確認してください。',
    'Starre, nicht biegbare oder gewachste Sendungen können in Sortiermaschinen beschädigt werden – am Schalter abgeben.',
  ),
  goodsWarn: line(
    '国际平信和明信片仅限纸质通信文件。夹带小礼物、贴纸或商品须走国际小包/包裹并办理海关申报（CN22/CN23 或电子预申报），直接贴平信邮票投筒易被退回或扣留。',
    '國際平信和明信片僅限紙本通信文件。夾帶小禮物、貼紙或商品須走國際小包/包裹並辦理海關申報（CN22/CN23 或電子預申報），直接貼平信郵票投筒易被退回或扣留。',
    'International letters and postcards are for paper correspondence only. Goods require a small packet or parcel service with customs declaration (CN22/CN23 or electronic data)—posting them as ordinary letters risks return or seizure.',
    '国際普通手紙・はがきは紙の通信文専用です。物品を同封すると税関申告（CN22/CN23・電子データ）と小形包装物・小包の手続きが必要になり、普通郵便で投函すると返送される恐れがあります。',
    'Internationale Briefe und Postkarten sind nur für Dokumente. Waren erfordern Zollinhaltserklärung (CN22/CN23) und Warenpost/Paket – sonst droht Rücksendung.',
  ),
  nearbyTitle: line(
    '附近邮局与邮筒',
    '附近郵局與郵筒',
    'Nearby post offices & postboxes',
    '近くの郵便局・ポスト',
    'Postfilialen & Briefkästen in der Nähe',
  ),
  placePlaceholder: line(
    '输入城市、街道或邮编（如 东京新宿 / Paris 75001）',
    '輸入城市、街道或郵遞區號（如 台北車站 / Paris 75001）',
    'City, street or postcode (e.g. Shinjuku Tokyo / Paris 75001)',
    '市区町村・駅名・郵便番号（例：新宿駅 / Paris 75001）',
    'Stadt, Straße oder PLZ (z. B. Berlin Mitte / 75001)',
  ),
  locate: line('定位当前位置', '定位目前位置', 'Use my location', '現在地を使う', 'Standort nutzen'),
  locating: line('定位中…', '定位中…', 'Locating…', '取得中…', 'Suche läuft…'),
  locDenied: line(
    '未获得定位权限，请在上方输入城市、街道或邮编查询。',
    '未取得定位權限，請在上方輸入城市、街道或郵遞區號查詢。',
    'Location unavailable—enter a city, street or postcode above instead.',
    '位置情報を取得できませんでした。上の欄に地名や郵便番号を入力してください。',
    'Standort nicht verfügbar – bitte oben Stadt, Straße oder PLZ eingeben.',
  ),
  postOffice: line('找邮局', '找郵局', 'Post offices', '郵便局を探す', 'Postfilialen'),
  postBox: line('找邮筒', '找郵筒', 'Postboxes', 'ポストを探す', 'Briefkästen'),
  checklistTitle: line(
    '首次寄件 · 投递前核对',
    '首次寄件 · 投遞前核對',
    'First-time pre-drop checklist',
    '投函前の確認チェックリスト',
    'Checkliste vor dem Absenden',
  ),
  backupTitle: line(
    '本地设置备份',
    '本地設定備份',
    'Local settings backup',
    'ローカル設定のバックアップ',
    'Lokale Einstellungen sichern',
  ),
  exportBtn: line('导出 JSON', '匯出 JSON', 'Export JSON', 'JSON を書き出す', 'JSON exportieren'),
  importBtn: line('导入 JSON', '匯入 JSON', 'Import JSON', 'JSON を読み込む', 'JSON importieren'),
  imported: line(
    '已导入本地设置',
    '已匯入本地設定',
    'Settings imported',
    '設定を読み込みました',
    'Einstellungen importiert',
  ),
  importFail: line(
    '文件格式无效',
    '檔案格式無效',
    'Invalid backup file',
    'ファイル形式が無効です',
    'Ungültige Datei',
  ),
}

const presets = [
  { id: 'card', label: '148×100 (Postcard)', l: 148, w: 100, t: 1 },
  { id: 'dl', label: '220×110 (DL)', l: 220, w: 110, t: 3 },
  { id: 'c6', label: '162×114 (C6)', l: 162, w: 114, t: 3 },
  { id: 'c5', label: '229×162 (C5)', l: 229, w: 162, t: 4 },
  { id: 'c4', label: '324×229 (C4)', l: 324, w: 229, t: 6 },
  { id: 'sq', label: '150×150 (Square)', l: 150, w: 150, t: 2 },
]

const STOCK_KEY = 'postatlas.stamps.v1'
type StockBook = Record<string, StampStock[]>

function loadStockBook(): StockBook {
  try {
    const raw = localStorage.getItem(STOCK_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export type Size = { length: string; width: string; thickness: string }
export type EnvelopeForm = Size & { greeting: boolean }

function SizeFields({
  lang,
  size,
  setSize,
}: {
  lang: Locale
  size: Size
  setSize: (size: Size) => void
}) {
  return (
    <>
      <div className="quick preset-row">
        {presets.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              setSize({ length: String(p.l), width: String(p.w), thickness: String(p.t) })
            }}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="calc">
        {(['length', 'width', 'thickness'] as const).map((key) => (
          <label className="field" key={key}>
            <span className="caption">{copy[key][lang]}</span>
            <input
              type="number"
              min="0"
              step="any"
              value={size[key]}
              onChange={(e) => setSize({ ...size, [key]: e.target.value })}
            />
          </label>
        ))}
      </div>
    </>
  )
}

// Weight-only searches show the smallest eligible format at that weight.
export function GermanLetterSize({
  lang,
  value,
  onChange,
  international,
  approval,
}: {
  lang: Locale
  value?: Size
  onChange: (next: Size | undefined) => void
  international: boolean
  approval: string
}) {
  const title = line(
    '量一下信封',
    '量一下信封',
    'Measure your envelope',
    '封筒の寸法',
    'Umschlag messen',
  )[lang]
  const hint = line(
    '不填尺寸时显示该重量下最小规格的价格。',
    '不填尺寸時顯示該重量下最小規格的價格。',
    'Without measurements, prices assume the smallest format for this weight.',
    '未入力の場合、その重量で最小の規格の料金を表示します。',
    'Ohne Maße gilt das kleinste Format für dieses Gewicht.',
  )[lang]
  const docs = line(
    '国际信件仅限文件。',
    '國際信件僅限文件。',
    'International letters carry documents only.',
    '国際書状は書類に限ります。',
    'Internationale Briefe dürfen nur Dokumente enthalten.',
  )[lang]
  const status = line(
    '德国联邦网络局：临时批准',
    '德國聯邦網路局：暫行核准',
    'Provisional approval by Bundesnetzagentur',
    '連邦ネットワーク庁の暫定認可',
    'Vorläufige Genehmigung der Bundesnetzagentur',
  )[lang]
  const reset = line('清除尺寸', '清除尺寸', 'Clear measurements', '寸法をクリア', 'Maße löschen')[lang]
  return (
    <>
      <p>
        {!value && hint} {international && docs}
      </p>
      <details className="tool-details de-letter-size">
        <summary>
          {title}
          {value ? ' · ' + [value.length, value.width, value.thickness].join(' × ') + ' mm' : ''}
        </summary>
        <SizeFields
          lang={lang}
          size={value ?? { length: '', width: '', thickness: '' }}
          setSize={onChange}
        />
        {value && (
          <button type="button" onClick={() => onChange(undefined)}>
            {reset}
          </button>
        )}
        <div className="sources">
          <a href={approval} target="_blank" rel="noreferrer">
            {status}
          </a>
        </div>
      </details>
    </>
  )
}
export function JapanLetterSize({
  lang,
  value,
  onChange,
}: {
  lang: Locale
  value?: EnvelopeForm
  onChange: (next: EnvelopeForm) => void
}) {
  const size = value ?? { length: '220', width: '110', thickness: '3', greeting: false }
  return (
    <details className="tool-details jp-letter-size">
      <summary>
        {copy.jpSize[lang]} ·{' '}
        {value
          ? [size.length, size.width, size.thickness].join(' × ') + ' mm'
          : '140–235 × 90–120 × ≤10 mm'}
        {size.greeting && ' · Greeting Card ≤25 g'}
      </summary>
      <p>{copy.jpOrdinary[lang]}</p>
      <SizeFields
        lang={lang}
        size={size}
        setSize={(next) => onChange({ ...next, greeting: size.greeting })}
      />
      <div className="check-options">
        <label>
          <input
            type="checkbox"
            checked={size.greeting}
            onChange={(e) => onChange({ ...size, greeting: e.target.checked })}
          />
          <span>{copy.jpGreeting[lang]}</span>
        </label>
      </div>
      <div className="sources">
        <a href={operators.JP.international} target="_blank" rel="noreferrer">
          日本郵便 · 手紙
        </a>
        <a href={operators.JP.airEnvelope.greeting} target="_blank" rel="noreferrer">
          日本郵便 · Greeting Card · {operators.JP.airEnvelope.checked}
        </a>
      </div>
    </details>
  )
}

export default function ToolsPanel({
  lang,
  from,
  to,
  kind,
  currency,
  quotedMinor,
  jpEditor,
}: {
  lang: Locale
  from: string
  to: string
  kind: Kind
  currency: string
  quotedMinor?: number
  jpEditor?: ReactNode
}) {
  const factor = minorFactor(currency)
  const stepStr = factor === 1 ? '1' : factor === 1000 ? '0.001' : '0.01'
  const [targetMajor, setTargetMajor] = useState(
    quotedMinor ? String(majorAmount(quotedMinor, currency)) : '',
  )
  const [affixedMajor, setAffixedMajor] = useState('0')
  const [stockBook, setStockBook] = useState<StockBook>({})
  const [newVal, setNewVal] = useState('')
  const [newQty, setNewQty] = useState('5')
  const [backupMsg, setBackupMsg] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  // Size checker state
  const [size, setSize] = useState<Size>(
    kind === 'card'
      ? { length: '148', width: '100', thickness: '1' }
      : { length: '220', width: '110', thickness: '3' },
  )
  const { length: len, width: wid, thickness: thk } = size
  const [rigid, setRigid] = useState(false)
  const [hasGoods, setHasGoods] = useState(false)

  // Nearby map finder state (strictly on-demand geolocation, never stored)
  const [place, setPlace] = useState('')
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null)
  const [locState, setLocState] = useState<'idle' | 'loading' | 'denied'>('idle')

  // Checklist state
  const [checked, setChecked] = useState<Record<string, boolean>>({})

  useEffect(() => {
    setStockBook(loadStockBook())
  }, [])

  useEffect(() => {
    if (quotedMinor !== undefined) setTargetMajor(String(majorAmount(quotedMinor, currency)))
    else setTargetMajor('')
  }, [quotedMinor, currency])

  const stock = stockBook[currency] || []
  function saveStock(next: StampStock[]) {
    const updated = { ...stockBook, [currency]: next }
    setStockBook(updated)
    try {
      localStorage.setItem(STOCK_KEY, JSON.stringify(updated))
    } catch {}
  }

  const parsedTarget = Number(targetMajor)
  const parsedAffixed = Number(affixedMajor)
  const targetMinor =
    Number.isFinite(parsedTarget) && parsedTarget > 0 ? toMinor(parsedTarget, currency) : 0
  const affixedMinor =
    Number.isFinite(parsedAffixed) && parsedAffixed > 0 ? toMinor(parsedAffixed, currency) : 0
  const diffMinor = targetMinor - affixedMinor
  const plan = diffMinor > 0 && stock.length > 0 ? solveStamps(diffMinor, stock) : null
  const fmt = (minor: number) => tariffAmount(minor, currency, lang)

  function addStamp() {
    const v = Number(newVal)
    const c = Math.floor(Number(newQty))
    if (!Number.isFinite(v) || v <= 0 || !Number.isFinite(c) || c <= 0) return
    const minor = toMinor(v, currency)
    if (minor <= 0) return
    const next = [...stock]
    const idx = next.findIndex((s) => s.value === minor)
    if (idx >= 0) next[idx] = { value: minor, count: next[idx].count + c }
    else next.push({ value: minor, count: c })
    next.sort((a, b) => b.value - a.value)
    saveStock(next)
    setNewVal('')
  }

  function loadCommon() {
    const vals = commonDenominations[currency] || [10, 50, 100, 200, 500]
    const existing = new Map(stock.map((s) => [s.value, s.count]))
    for (const v of vals) if (!existing.has(v)) existing.set(v, 5)
    saveStock(
      [...existing.entries()]
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => b.value - a.value),
    )
  }

  // Size diagnostics
  const l = Math.max(Number(len) || 0, Number(wid) || 0)
  const w = Math.min(Number(len) || 0, Number(wid) || 0)
  const t = Number(thk) || 0
  const warnings: string[] = []
  if (l > 0 && w > 0) {
    if (l < 140 || w < 90) warnings.push(copy.tooSmall[lang])
    if (l < w * 1.4) warnings.push(copy.badRatio[lang])
  }
  if (t > 20) warnings.push(copy.thick20[lang])
  else if (t > 10) warnings.push(copy.thick10[lang])
  else if (t > 5) warnings.push(copy.thick5[lang])
  if (rigid) warnings.push(copy.rigidWarn[lang])
  if (hasGoods) warnings.push(copy.goodsWarn[lang])

  // Map links
  const fallbackRegion = region(from, 'en')
  const queryText = place.trim() || fallbackRegion
  function mapLinks(kindWord: 'post office' | 'postbox') {
    if (coords) {
      const { lat, lon } = coords
      return {
        osm: `https://www.openstreetmap.org/search?query=${encodeURIComponent(kindWord)}#map=16/${lat.toFixed(5)}/${lon.toFixed(5)}`,
        google: `https://www.google.com/maps/search/${encodeURIComponent(kindWord)}/@${lat.toFixed(5)},${lon.toFixed(5)},15z`,
        apple: `https://maps.apple.com/?q=${encodeURIComponent(kindWord)}&sll=${lat.toFixed(5)},${lon.toFixed(5)}`,
      }
    }
    const q = `${kindWord} ${queryText}`
    return {
      osm: `https://www.openstreetmap.org/search?query=${encodeURIComponent(q)}`,
      google: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`,
      apple: `https://maps.apple.com/?q=${encodeURIComponent(q)}`,
    }
  }
  const officeMaps = mapLinks('post office')
  const boxMaps = mapLinks('postbox')

  function locateMe() {
    if (!('geolocation' in navigator)) {
      setLocState('denied')
      return
    }
    setLocState('loading')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude })
        setLocState('idle')
      },
      () => {
        setCoords(null)
        setLocState('denied')
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    )
  }

  // Pre-drop checklist items tailored to domestic/international & postcard/letter
  const international = from !== to
  const checklist = [
    {
      id: 'paper',
      text: line(
        international
          ? '确认仅装纸质信件/明信片，无贴纸、徽章或小礼物（含物品须改走小包并报关）'
          : '确认信封封口平整牢固（印刷品须先验视后再封口）',
        international
          ? '確認僅裝紙本信件/明信片，無貼紙、徽章或小禮物（含物品須改走小包並報關）'
          : '確認信封封口平整牢固（印刷品須先查驗後再封口）',
        international
          ? 'Paper correspondence only—no stickers, pins or gifts inside (goods need customs & packet/parcel)'
          : 'Sealed cleanly and flat (leave printed matter open if counter inspection is required)',
        international
          ? '紙の通信文のみ（シールや小物を同封する場合は税関申告・小形包装物が必要）'
          : 'しっかり封をして平らにする（印刷物は窓口確認が必要な場合は封をせず持参）',
        international
          ? 'Nur Papierdokumente – keine Sticker oder Geschenke (Waren erfordern Zoll/Päckchen)'
          : 'Sauber verschlossen und flach (Drucksachen bei Prüfpflicht erst am Schalter schließen)',
      )[lang],
    },
    {
      id: 'address',
      text: line(
        international
          ? '地址按目的地格式写清邮编，最末行大写英文国名（从中国寄出另附中文国名）'
          : '写清收件人姓名、详细地址和邮编，并在左上角或背面写回邮地址',
        international
          ? '地址依目的地格式寫清郵遞區號，最後一行大寫英文國名'
          : '寫清收件人姓名、詳細地址與郵遞區號，並在左上角或背面寫寄件人地址',
        international
          ? 'Destination address formatted with postcode and uppercase destination country on the last line'
          : 'Recipient name, full address, postcode and return address clearly written',
        international
          ? '宛先国の書式・郵便番号で記入し、最終行に国名を大文字ローマ字で明記'
          : '受取人の氏名・住所・郵便番号と差出人住所を明記',
        international
          ? 'Zielanschrift mit Postleitzahl und Zielland in Großbuchstaben in der letzten Zeile'
          : 'Empfänger, vollständige Anschrift, Postleitzahl und Absender lesbar eingetragen',
      )[lang],
    },
    ...(international
      ? [
          {
            id: 'air',
            text: line(
              '航空件正面已写明 AIR MAIL / PAR AVION 或贴好航空标签',
              '航空件正面已寫明 AIR MAIL / PAR AVION 或貼好航空標籤',
              'Marked AIR MAIL / PAR AVION (or airmail sticker) on the front for airmail',
              '航空便の場合は表面に AIR MAIL と明記（または航空便シールを貼付）',
              'Bei Luftpost AIR MAIL / PAR AVION oder Luftpost-Aufkleber auf der Vorderseite',
            )[lang],
          },
        ]
      : []),
    {
      id: 'stamp',
      text: line(
        '邮票为官方运营商有效新票（非盖销票、非旅游纪念品店私营贴纸、英国常备票须带条码），贴在右上角',
        '郵票為官方營運商有效新票（非蓋銷票、非景點私營貼紙、英國常備票須帶條碼），貼於右上角',
        'Valid unused official operator stamps in top-right corner (not cancelled, not tourist private labels, UK definitives barcoded)',
        '正規事業者の未使用切手を右上に貼付（使用済み・土産店の民間ラベル不可）',
        'Gültige, unbenutzte Marken der offiziellen Post rechts oben (keine privaten Touristen-Sticker)',
      )[lang],
    },
    {
      id: 'drop',
      text: line(
        '认准官方邮筒颜色与国际/本地投口，核对当日末班收信时间；需挂号或收据则直接交人工柜台',
        '認準官方郵筒顏色與國際/本地投口，核對當日末班收信時間；需掛號或收據則直接交人工櫃檯',
        'Match official postbox color & slot and check last collection—use a counter for registered mail or a receipt',
        '公式ポストの色・投入口・最終取集時刻を確認。書留や控えが必要なら必ず窓口へ',
        'Offizielle Briefkastenfarbe, Schlitz und letzte Leerung prüfen – für Einschreiben/Beleg zum Schalter',
      )[lang],
    },
  ]

  function exportSettings() {
    try {
      const payload = {
        version: 1,
        theme: localStorage.getItem('theme') || '',
        fx: localStorage.getItem('fx') || '',
        lastRoute: localStorage.getItem('lastRoute') || '',
        stamps: stockBook,
      }
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'postatlas-settings.json'
      a.click()
      URL.revokeObjectURL(url)
    } catch {}
  }

  function importSettings(file: File | undefined) {
    if (!file) return
    file
      .text()
      .then((raw) => {
        const data = JSON.parse(raw)
        if (!data || typeof data !== 'object' || data.version !== 1) throw new Error('bad')
        if (typeof data.fx === 'string') localStorage.setItem('fx', data.fx)
        if (typeof data.theme === 'string' && (data.theme === 'light' || data.theme === 'dark')) {
          localStorage.setItem('theme', data.theme)
        }
        if (data.stamps && typeof data.stamps === 'object') {
          localStorage.setItem(STOCK_KEY, JSON.stringify(data.stamps))
          setStockBook(data.stamps as StockBook)
        }
        setBackupMsg(copy.imported[lang])
      })
      .catch(() => setBackupMsg(copy.importFail[lang]))
  }

  return (
    <div className="tools-stack">
      <section className="tool-section" aria-label={copy.stampTitle[lang]}>
        <div className="line">
          <h2>
            {copy.stampTitle[lang]} · {currency}
          </h2>
          {quotedMinor !== undefined && (
            <button
              type="button"
              className="aslink"
              onClick={() => setTargetMajor(String(majorAmount(quotedMinor, currency)))}
            >
              {copy.useQuote[lang]} ({fmt(quotedMinor)})
            </button>
          )}
        </div>
        <div className="calc">
          <label className="field">
            <span className="caption">
              {copy.target[lang]} ({currency})
            </span>
            <input
              type="number"
              min="0"
              step={stepStr}
              inputMode="decimal"
              value={targetMajor}
              onChange={(e) => setTargetMajor(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="caption">
              {copy.affixed[lang]} ({currency})
            </span>
            <input
              type="number"
              min="0"
              step={stepStr}
              inputMode="decimal"
              value={affixedMajor}
              onChange={(e) => setAffixedMajor(e.target.value)}
            />
          </label>
        </div>
        {targetMinor > 0 && (
          <p className="tool-result" role="status">
            {diffMinor > 0 ? (
              <>
                <strong>
                  {copy.needMore[lang]} · {fmt(diffMinor)}
                </strong>
              </>
            ) : diffMinor === 0 ? (
              <strong>{copy.covered[lang]}</strong>
            ) : (
              <strong>
                {copy.overpaid[lang]} · +{fmt(-diffMinor)}
              </strong>
            )}
          </p>
        )}
        <details className="tool-details">
          <summary>{copy.stockSummary[lang]}</summary>
          <div className="stock-add">
            <label className="field">
              <span className="caption">
                {copy.denomination[lang]} ({currency})
              </span>
              <input
                type="number"
                min="0"
                step={stepStr}
                inputMode="decimal"
                value={newVal}
                onChange={(e) => setNewVal(e.target.value)}
              />
            </label>
            <label className="field">
              <span className="caption">{copy.qty[lang]}</span>
              <input
                type="number"
                min="1"
                step="1"
                value={newQty}
                onChange={(e) => setNewQty(e.target.value)}
              />
            </label>
            <button type="button" className="tool-btn" onClick={addStamp}>
              <Plus size={16} />
              {copy.add[lang]}
            </button>
            <button type="button" className="aslink" onClick={loadCommon}>
              {copy.loadPreset[lang]}
            </button>
          </div>
          {stock.length > 0 && (
            <ul className="stock-list">
              {stock.map((s) => (
                <li key={s.value}>
                  <span>
                    {fmt(s.value)} × {s.count}
                  </span>
                  <button
                    type="button"
                    className="icon"
                    aria-label={'Remove ' + fmt(s.value)}
                    onClick={() => saveStock(stock.filter((x) => x.value !== s.value))}
                  >
                    <Trash2 size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {plan && (
            <div className="tool-result" role="status">
              {plan.status === 'short' ? (
                <p>
                  {copy.shortStock[lang]} {fmt(plan.remaining)}
                </p>
              ) : (
                <>
                  <strong>
                    {plan.status === 'exact' ? copy.exactMatch[lang] : copy.overpayMatch[lang]} ·{' '}
                    {fmt(plan.total)}
                    {plan.overpay > 0 && ` (+${fmt(plan.overpay)})`}
                  </strong>
                  <p>{plan.picks.map((p) => `${fmt(p.value)} × ${p.count}`).join(' + ')}</p>
                </>
              )}
            </div>
          )}
        </details>
      </section>

      <section className="tool-section" aria-label={copy.sizeTitle[lang]}>
        <h2>{copy.sizeTitle[lang]}</h2>
        {jpEditor ?? <SizeFields lang={lang} size={size} setSize={setSize} />}
        <div className="check-options">
          <label>
            <input type="checkbox" checked={rigid} onChange={(e) => setRigid(e.target.checked)} />
            <span>{copy.rigid[lang]}</span>
          </label>
          <label>
            <input type="checkbox" checked={hasGoods} onChange={(e) => setHasGoods(e.target.checked)} />
            <span>{copy.goods[lang]}</span>
          </label>
        </div>
        <div className="tool-result" role="status">
          {warnings.length === 0 ? (
            jpEditor ? null : (
              <p className="ok-line">
                <Check size={16} aria-hidden /> {copy.sizeOk[lang]}
              </p>
            )
          ) : (
            <ul className="warn-list">
              {warnings.map((msg) => (
                <li key={msg}>{msg}</li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="tool-section" aria-label={copy.nearbyTitle[lang]}>
        <div className="line">
          <h2>{copy.nearbyTitle[lang]}</h2>
          <button type="button" className="aslink" onClick={locateMe}>
            <LocateFixed size={15} />
            {locState === 'loading' ? copy.locating[lang] : copy.locate[lang]}
          </button>
        </div>
        <label className="field wide-field">
          <span className="caption">
            <MapPin size={13} aria-hidden /> {region(from, lang)}
          </span>
          <input
            type="search"
            value={place}
            placeholder={copy.placePlaceholder[lang]}
            onChange={(e) => {
              setPlace(e.target.value)
              setCoords(null)
            }}
          />
        </label>
        {locState === 'denied' && <p role="status">{copy.locDenied[lang]}</p>}
        <div className="map-groups">
          <div>
            <h3>{copy.postOffice[lang]}</h3>
            <div className="sources">
              <a href={officeMaps.osm} target="_blank" rel="noreferrer">
                OpenStreetMap <ArrowUpRight size={14} />
              </a>
              <a href={officeMaps.google} target="_blank" rel="noreferrer">
                Google Maps <ArrowUpRight size={14} />
              </a>
              <a href={officeMaps.apple} target="_blank" rel="noreferrer">
                Apple Maps <ArrowUpRight size={14} />
              </a>
            </div>
          </div>
          <div>
            <h3>{copy.postBox[lang]}</h3>
            <div className="sources">
              <a href={boxMaps.osm} target="_blank" rel="noreferrer">
                OpenStreetMap <ArrowUpRight size={14} />
              </a>
              <a href={boxMaps.google} target="_blank" rel="noreferrer">
                Google Maps <ArrowUpRight size={14} />
              </a>
              <a href={boxMaps.apple} target="_blank" rel="noreferrer">
                Apple Maps <ArrowUpRight size={14} />
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="tool-section" aria-label={copy.checklistTitle[lang]}>
        <h2>
          {copy.checklistTitle[lang]} · {region(from, lang)} → {region(to, lang)}
        </h2>
        <ul className="checklist">
          {checklist.map((item) => (
            <li key={item.id}>
              <label>
                <input
                  type="checkbox"
                  checked={!!checked[item.id]}
                  onChange={(e) => setChecked({ ...checked, [item.id]: e.target.checked })}
                />
                <span>{item.text}</span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      <section className="tool-section" aria-label={copy.backupTitle[lang]}>
        <div className="line">
          <h2>{copy.backupTitle[lang]}</h2>
          <div className="letter-actions">
            <button type="button" onClick={exportSettings}>
              <Download size={15} />
              {copy.exportBtn[lang]}
            </button>
            <button type="button" onClick={() => fileRef.current?.click()}>
              <Upload size={15} />
              {copy.importBtn[lang]}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              hidden
              onChange={(e) => importSettings(e.target.files?.[0])}
            />
          </div>
        </div>
        {backupMsg && <p role="status">{backupMsg}</p>}
      </section>
    </div>
  )
}

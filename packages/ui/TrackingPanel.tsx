import { useEffect, useState } from 'react'
import { ArrowUpRight, BookmarkPlus, Copy, Search, Trash2 } from 'lucide-react'
import { parseTracking, trackingByCode, trackingPortals, type S10Service } from '../calculator/tracking'
import { translate, type Locale } from '../i18n'
import { region, normalize, searchTokens } from './AreaPicker'

function line(cn: string, tw: string, en: string, ja: string, de: string): Record<Locale, string> {
  return { 'zh-CN': cn, 'zh-TW': tw, en, ja, de }
}

const copy = {
  inputLabel: line(
    '输入单号识别寄出地与业务类型',
    '輸入單號識別寄出地與業務類型',
    'Enter tracking number (UPU S10 or operator ID)',
    'お問い合わせ番号を入力（UPU S10 等）',
    'Sendungsnummer eingeben (UPU S10 o. Ä.)',
  ),
  placeholder: line(
    '例如 RA123456785JP 或 RR123456789CN',
    '例如 RA123456785JP 或 RR123456789CN',
    'e.g. RA123456785JP or RR123456789CN',
    '例：RA123456785JP',
    'z. B. RA123456785JP',
  ),
  notePlaceholder: line(
    '备注（仅保存在本机浏览器）',
    '備註（僅保存在本機瀏覽器）',
    'Optional note (saved locally only)',
    'メモ（この端末のみ保存）',
    'Notiz (nur lokal gespeichert)',
  ),
  save: line('保存到本机', '儲存到本機', 'Save locally', '端末に保存', 'Lokal speichern'),
  copyCode: line('复制单号', '複製單號', 'Copy number', '番号をコピー', 'Nummer kopieren'),
  s10Valid: line(
    'UPU S10 国际单号 · 校验位有效',
    'UPU S10 國際單號 · 校驗碼有效',
    'UPU S10 international code · Check digit valid',
    'UPU S10 国際番号 · チェックデジット有効',
    'UPU-S10-Code · Prüfziffer gültig',
  ),
  s10BadCheck: line(
    'UPU S10 格式但校验位不符，请核对字母或数字是否抄错',
    'UPU S10 格式但校驗碼不符，請核對字母或數字是否抄錯',
    'Matches UPU S10 shape, but the check digit does not match—double-check the digits',
    'UPU S10 形式ですがチェックデジットが一致しません。入力を確認してください',
    'UPU-S10-Format, aber Prüfziffer stimmt nicht – Eingabe prüfen',
  ),
  generic: line(
    '本地或运营商自定义单号，请在对应官网输入查询',
    '本地或營運商自訂單號，請在對應官網輸入查詢',
    'Domestic or carrier-specific number—check on the operator’s official tracker below',
    '国内・事業者独自の番号です。公式追跡ページで確認してください',
    'Nationale oder anbieterspezifische Nummer – auf der offiziellen Seite prüfen',
  ),
  originPortal: line(
    '寄出地官方追踪',
    '寄出地官方追蹤',
    'Origin official tracking',
    '差出国の公式追跡',
    'Absenderland-Verfolgung',
  ),
  destPortal: line(
    '目的地官方追踪',
    '目的地官方追蹤',
    'Destination official tracking',
    '宛先国の公式追跡',
    'Zielland-Verfolgung',
  ),
  savedTitle: line(
    '本机保存的单号',
    '本機儲存的單號',
    'Saved tracking numbers',
    '保存した番号',
    'Gespeicherte Nummern',
  ),
  directoryTitle: line(
    '官方邮政追踪入口',
    '官方郵政追蹤入口',
    'Official postal tracking portals',
    '公式郵便追跡ページ一覧',
    'Offizielle Sendungsverfolgung',
  ),
  filterPlaceholder: line(
    '搜索国家、邮政公司或代码',
    '搜尋國家、郵政公司或代碼',
    'Filter country, operator or code',
    '国名・事業者・コードで絞り込み',
    'Land, Anbieter oder Code filtern',
  ),
  uHint: line(
    'U 开头的国际编码通常为普通非追踪邮件，出境后目的地往往不再更新轨迹。',
    'U 開頭的國際編碼通常為普通非追蹤郵件，出境後目的地往往不再更新軌跡。',
    'Codes starting with U are typically untracked ordinary items—destination tracking rarely updates after export.',
    'U 始まりの番号は通常追跡なし扱いとなり、出国後は記録が更新されないことが一般的です。',
    'Codes mit U sind meist ungetrackte Sendungen – nach dem Export gibt es selten Updates.',
  ),
}

const serviceLabel: Record<S10Service, Record<Locale, string>> = {
  registered: line(
    '挂号函件 (R*)',
    '掛號函件 (R*)',
    'Registered letter (R*)',
    '書留 (R*)',
    'Einschreiben (R*)',
  ),
  trackedLetter: line(
    '可追踪信函 (L*)',
    '可追蹤信函 (L*)',
    'Tracked letter (L*)',
    '追跡付き手紙 (L*)',
    'Tracked Brief (L*)',
  ),
  ems: line(
    '特快专递 EMS (E*)',
    '特快專遞 EMS (E*)',
    'EMS Express (E*)',
    'EMS (E*)',
    'EMS Express (E*)',
  ),
  parcel: line('国际包裹 (C*)', '國際包裹 (C*)', 'Parcel (C*)', '国際小包 (C*)', 'Paket (C*)'),
  insured: line(
    '保价邮件 (V*)',
    '保價郵件 (V*)',
    'Insured item (V*)',
    '保険付郵便 (V*)',
    'Wertsendung (V*)',
  ),
  untracked: line(
    '非追踪编码 (U*)',
    '非追蹤編碼 (U*)',
    'Untracked code (U*)',
    '追跡なし区分 (U*)',
    'Ohne Verfolgung (U*)',
  ),
  other: line('其他业务编码', '其他業務編碼', 'Other postal class', 'その他区分', 'Sonstige Klasse'),
}

type SavedItem = { code: string; note: string; to: string }
const TRACK_KEY = 'postatlas.tracks.v1'

function loadSaved(): SavedItem[] {
  try {
    const raw = localStorage.getItem(TRACK_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export default function TrackingPanel({ lang, from, to }: { lang: Locale; from: string; to: string }) {
  const t = translate(lang)
  const [input, setInput] = useState('')
  const [note, setNote] = useState('')
  const [copied, setCopied] = useState('')
  const [query, setQuery] = useState('')
  const [saved, setSaved] = useState<SavedItem[]>([])

  useEffect(() => {
    setSaved(loadSaved())
  }, [])

  const parsed = parseTracking(input)
  const originPortal = parsed?.origin ? trackingByCode.get(parsed.origin) : trackingByCode.get(from)
  const destPortal = trackingByCode.get(to)

  function persist(next: SavedItem[]) {
    setSaved(next)
    try {
      localStorage.setItem(TRACK_KEY, JSON.stringify(next))
    } catch {}
  }

  function saveCurrent() {
    if (!parsed) return
    const next = [
      { code: parsed.code, note: note.trim(), to },
      ...saved.filter((item) => item.code !== parsed.code),
    ].slice(0, 30)
    persist(next)
    setNote('')
  }

  async function copyNumber(code: string) {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(code)
      setTimeout(() => setCopied(''), 1600)
    } catch {
      window.prompt(copy.copyCode[lang], code)
    }
  }

  const key = normalize(query)
  const visiblePortals = trackingPortals
    .filter((p) => !key || searchTokens(p.code).includes(key) || normalize(p.operator).includes(key))
    .sort((a, b) => {
      const rank = (c: string) => (c === from ? 0 : c === to ? 1 : 2)
      return (
        rank(a.code) - rank(b.code) || region(a.code, lang).localeCompare(region(b.code, lang), lang)
      )
    })

  return (
    <div className="tools-stack">
      <section className="tool-section" aria-label={copy.inputLabel[lang]}>
        <div className="calc">
          <label className="field wide-field">
            <span className="caption">{copy.inputLabel[lang]}</span>
            <input
              type="text"
              value={input}
              placeholder={copy.placeholder[lang]}
              onChange={(e) => setInput(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="caption">{copy.notePlaceholder[lang]}</span>
            <input type="text" value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
        </div>

        {parsed && (
          <div className="tool-result" role="status">
            <p>
              <strong>{parsed.code}</strong> ·{' '}
              {parsed.format === 's10'
                ? parsed.validCheckDigit
                  ? copy.s10Valid[lang]
                  : copy.s10BadCheck[lang]
                : copy.generic[lang]}
            </p>
            {parsed.format === 's10' && (
              <p>
                {parsed.service && serviceLabel[parsed.service][lang]}
                {parsed.origin && ` · ${region(parsed.origin, lang)} (${parsed.origin})`}
              </p>
            )}
            {parsed.service === 'untracked' && <p>{copy.uHint[lang]}</p>}
            <div className="letter-actions">
              <button type="button" onClick={() => copyNumber(parsed.code)}>
                <Copy size={15} />
                {copied === parsed.code ? t('copiedAddress') : copy.copyCode[lang]}
              </button>
              <button type="button" onClick={saveCurrent}>
                <BookmarkPlus size={15} />
                {copy.save[lang]}
              </button>
            </div>
            <div className="sources">
              {originPortal && (
                <a href={originPortal.url} target="_blank" rel="noreferrer">
                  {copy.originPortal[lang]} · {region(originPortal.code, lang)} ({originPortal.operator})
                  <ArrowUpRight size={15} />
                </a>
              )}
              {destPortal && destPortal.code !== originPortal?.code && (
                <a href={destPortal.url} target="_blank" rel="noreferrer">
                  {copy.destPortal[lang]} · {region(destPortal.code, lang)} ({destPortal.operator})
                  <ArrowUpRight size={15} />
                </a>
              )}
            </div>
          </div>
        )}
      </section>

      {saved.length > 0 && (
        <section className="tool-section" aria-label={copy.savedTitle[lang]}>
          <h2>{copy.savedTitle[lang]}</h2>
          <ul className="saved-tracks">
            {saved.map((item) => {
              const info = parseTracking(item.code)
              const orig = info?.origin ? trackingByCode.get(info.origin) : undefined
              const dest = trackingByCode.get(item.to)
              return (
                <li key={item.code}>
                  <div>
                    <strong>{item.code}</strong>
                    {item.note && <span> · {item.note}</span>}
                    <div className="sources">
                      {orig && (
                        <a href={orig.url} target="_blank" rel="noreferrer">
                          {region(orig.code, lang)} <ArrowUpRight size={14} />
                        </a>
                      )}
                      {dest && dest.code !== orig?.code && (
                        <a href={dest.url} target="_blank" rel="noreferrer">
                          {region(dest.code, lang)} <ArrowUpRight size={14} />
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="letter-actions">
                    <button type="button" onClick={() => copyNumber(item.code)}>
                      <Copy size={15} />
                      {copied === item.code ? t('copiedAddress') : copy.copyCode[lang]}
                    </button>
                    <button
                      type="button"
                      className="icon"
                      aria-label={'Delete ' + item.code}
                      onClick={() => persist(saved.filter((x) => x.code !== item.code))}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <section className="tool-section" aria-label={copy.directoryTitle[lang]}>
        <div className="line">
          <h2>{copy.directoryTitle[lang]}</h2>
          <small>{visiblePortals.length}</small>
        </div>
        <label className="finder">
          <Search size={18} aria-hidden />
          <input
            type="search"
            value={query}
            placeholder={copy.filterPlaceholder[lang]}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <div className="guide">
          {visiblePortals.map((p) => (
            <a key={p.code} href={p.url} target="_blank" rel="noreferrer">
              {region(p.code, lang)} · {p.operator}
              <ArrowUpRight size={15} />
            </a>
          ))}
        </div>
      </section>
    </div>
  )
}

import { revealTheme, swapMotion, useMarker } from '../../../packages/ui/motion'
import { useRates } from '../../../packages/ui/useRates'
import { currencies, exchange } from '../../../packages/calculator/fx'
import Envelope from '../../../packages/ui/Envelope'
import { GuideDirectory, StarterGuide } from '../../../packages/ui/StarterGuide'
import DetailedGuide from '../../../packages/ui/DetailedGuide'
import CounterCard from '../../../packages/ui/CounterCard'
import ChinaGuide from '../../../packages/ui/ChinaGuide'
import JapanGuide from '../../../packages/ui/JapanGuide'
import SenderNotes from '../../../packages/ui/SenderNotes'
import ToolsPanel, {
  JapanLetterSize,
  GermanLetterSize,
  type EnvelopeForm,
  type Size,
} from '../../../packages/ui/ToolsPanel'
import TrackingPanel from '../../../packages/ui/TrackingPanel'
import availability from '../../../packages/postal-data/availability.json'
import cnGuide from '../../../packages/postal-data/CN-guide.json'
import postal from '../../../packages/postal-data/directory.json'
import { useEffect, useState, Fragment } from 'react'
import {
  ArrowLeftRight,
  ArrowUpRight,
  BookOpen,
  Calculator,
  ChevronDown,
  Globe,
  Link2,
  Moon,
  PackageSearch,
  Sun,
  Mail,
  Stamp,
  Check,
  ChevronRight,
} from 'lucide-react'
import { languages, translate, type Locale, type Label } from '../../../packages/i18n'
import { AreaPicker, region } from '../../../packages/ui/AreaPicker'
import {
  bands,
  tariffFor,
  quote,
  referenceTariffs,
  origin,
  priceLabel,
  units,
  type Kind,
  type Row,
} from '../../../packages/calculator'
import areas from '../../../packages/postal-data/areas.json'
const tabs = ['rates', 'guide', 'track', 'tools'] as const
const navIcons = [Mail, BookOpen, PackageSearch, Calculator]
type Tab = (typeof tabs)[number]
type Unit = keyof typeof units
const filters = ['all', 'box', 'registered', 'tracked'] as const
type Filter = (typeof filters)[number]
// Use the same HTML number grammar for typed, shared and saved weights.
// An explicit but malformed weight must never silently become the default 20 g.
function parseWeight(raw: string, unit: Unit | '') {
  const value = /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(raw) ? Number(raw) : NaN
  if (unit !== 'kg' || !Number.isFinite(value)) return { value, grams: unit ? value * units[unit] : NaN }
  // Scale the validated decimal before rounding to binary: 0.5001 * 1000
  // falls just below 500.1 g. Never round weights that really are in a tariff gap.
  const [coefficient, exponent = '0'] = raw.split(/[eE]/)
  return { value, grams: Number(`${coefficient}e${Number(exponent) + 3}`) }
}
// A rounded gram label can put an exact Bahamas half-ounce limit in the next
// price band. Preserve the tariff unit both on screen and when a tier is selected.
function displayBand(from: string, grams: number, lang: Locale) {
  if (from === 'BS') {
    const halves = Math.round((2 * grams) / units.oz)
    if (halves > 0 && (halves / 2) * units.oz === grams) {
      const value = halves / 2
      const label = halves % 2 ? (halves === 1 ? '½' : Math.floor(value) + '½') : String(value)
      return { label: label + ' oz', value: String(value), unit: 'oz' as const }
    }
  }
  return {
    label: grams.toLocaleString(lang, { maximumFractionDigits: 3 }) + ' g',
    value: String(grams),
    unit: 'g' as const,
  }
}
function matches(row: Row, f: Filter) {
  if (f === 'box') return ['label', 'box'].includes(row.method)
  if (f === 'registered')
    return [
      'registered',
      'simple',
      'drop',
      'localLetterReg',
      'otherLetterReg',
      'localPrintedReg',
      'otherPrintedReg',
    ].includes(row.service)
  if (f === 'tracked')
    return (
      ['tracked', 'receipt'].includes(row.proof) ||
      row.service === 'trackedSigned' ||
      (row.service === 'registered' && row.proof === 'signed')
    )
  return true
}
function Link({ url, title }: { url: string; title: string }) {
  return (
    <a href={url} target="_blank" rel="noreferrer">
      {title}
      <ArrowUpRight size={15} />
    </a>
  )
}
export default function App({ lang, base }: { lang: Locale; base: string }) {
  const t = translate(lang)
  const [tab, go] = useState<Tab>('rates'),
    [from, setFrom] = useState('JP'),
    [to, setTo] = useState('DE')
  const [kind, setKind] = useState<Kind>('letter'),
    [weight, weigh] = useState('20'),
    [unit, change] = useState<Unit | ''>('g')
  const [filter, select] = useState<Filter>('all'),
    [detail, expand] = useState(''),
    [copied, copy] = useState(false),
    [dark, theme] = useState(false)
  const [sheets, paper] = useState('2'),
    [gsm, paperWeight] = useState('80'),
    [env, envelope] = useState('5')
  const navMarker = useMarker(tab)
  const rateMarker = useMarker(tab + '-' + filter)
  const [fx, setFx] = useState('')
  const referenceRates = useRates(currencies.includes(fx))
  const [ready, init] = useState(false)
  const { value: parsedWeight, grams } = parseWeight(weight, unit)
  const card = kind === 'card',
    tiered = !card && !weight
  const estimated =
    Math.ceil((Math.max(0, +sheets) * Math.max(0, +gsm) * 0.21 * 0.297 + Math.max(0, +env)) * 10) / 10
  const now = new Date()
  const op = origin(from) ? tariffFor(from, undefined, now).edition.book : undefined
  // Do not use a 1 g placeholder to discover services with a higher quote floor.
  const ngLetter = from === 'NG' && kind === 'letter'
  const cnPrinted = from === 'CN' && to === 'CN' && kind === 'printed'
  const [jpSize, setJpSize] = useState<EnvelopeForm>()
  const [deSize, setDeSize] = useState<Size>()
  const isGermanLetter = !!op && 'localFormats' in op && kind === 'letter'
  const isJapanLetter = from === 'JP' && to !== 'JP' && kind === 'letter'
  const measured =
    isJapanLetter && jpSize
      ? {
          length: Number(jpSize.length),
          width: Number(jpSize.width),
          thickness: Number(jpSize.thickness),
          greeting: jpSize.greeting,
        }
      : isGermanLetter && deSize
        ? {
            length: Number(deSize.length),
            width: Number(deSize.width),
            thickness: Number(deSize.thickness),
            documents: true as const,
          }
        : undefined
  const jpEditor = isJapanLetter ? (
    <JapanLetterSize lang={lang} value={jpSize} onChange={setJpSize} />
  ) : isGermanLetter ? (
    <GermanLetterSize
      lang={lang}
      value={deSize}
      onChange={setDeSize}
      international={to !== from}
      approval={op.approval}
    />
  ) : undefined
  const ratesFor = (g: number) => quote(from, to, kind, g, undefined, now, measured)
  // A qualifying greeting is airmail only. Probe the first ordinary letter
  // tier too, so a table can show surface service above 25 g, but never below.
  const tableProbe = ngLetter && to !== from ? 20 : measured?.greeting ? 26 : 1
  const result = ratesFor(tiered ? tableProbe : grams)
  const incompleteEnvelope =
    measured &&
    [measured.length, measured.width, measured.thickness].some((n) => !Number.isFinite(n) || n <= 0)
  const printedGap = cnPrinted && !result.timing && result.error === 'unpriced'
  const ngWindow = ngLetter && bands(from, to, undefined, now).length > 0
  const ngWeightGap = ngWindow && !result.timing && result.error === 'unpriced'
  const ngRange = (g: number) => (to === from ? '1–' : g === 40 ? '21–' : '')
  const reviewDue =
    result.timing?.kind === 'unavailable' &&
    ['recheck-required', 'official-end', 'after-supported-range'].includes(result.timing.reason)
  const reference =
    filter === 'all' && (!result.error || result.error === 'unpriced')
      ? referenceTariffs(from, to, kind, tiered ? null : grams, undefined, now)
      : undefined
  const rows = result.rows.filter((r) => matches(r, filter))
  const doDomestic = from === 'DO' && to === 'DO'
  const serviceTitle = (name: Label) =>
    t(
      doDomestic && name === 'localLetterReg'
        ? 'doCiudad'
        : doDomestic && name === 'otherLetterReg'
          ? 'doInterior'
          : name,
    )

  const amount = (value: number) => (origin(from) ? priceLabel(value, from, lang) : '')
  const area = postal.entries[from as keyof typeof postal.entries]

  const params = new URLSearchParams({ from, to, kind, w: weight, unit, tab })
  if (isJapanLetter && jpSize) {
    params.set('mm', [jpSize.length, jpSize.width, jpSize.thickness].join(','))
    if (jpSize.greeting) params.set('greeting', '1')
  } else if (isGermanLetter && deSize) {
    params.set('mm', [deSize.length, deSize.width, deSize.thickness].join(','))
  }
  useEffect(() => {
    theme(document.documentElement.dataset.theme === 'dark')
    try {
      setFx(localStorage.getItem('fx') || '')
    } catch {}
    let p = new URLSearchParams(location.search)
    try {
      if (!p.size) p = new URLSearchParams(localStorage.getItem('lastRoute') || '')
    } catch {}
    const a = p.get('from') || '',
      b = p.get('to') || '',
      type = p.get('kind'),
      u = p.get('unit'),
      w = p.get('w'),
      page = p.get('tab')
    if (Object.hasOwn(areas, a)) setFrom(a)
    if (Object.hasOwn(areas, b)) setTo(b)
    if (type === 'card' || type === 'printed') setKind(type)
    if (((a === 'JP' && b !== 'JP') || a === 'DE') && type === 'letter' && p.has('mm')) {
      const parts = p.get('mm')!.split(',')
      const [length = '', width = '', thickness = ''] =
        parts.length === 3
          ? parts.map((s) => (/^(?:[0-9]+(?:[.][0-9]+)?|[.][0-9]+)$/.test(s) ? s : ''))
          : []
      if (a === 'DE') setDeSize({ length, width, thickness })
      else setJpSize({ length, width, thickness, greeting: p.get('greeting') === '1' })
    }
    // Missing weights use the default 20 g, never 20 kg/oz/lb. Keep an
    // unsupported explicit unit unresolved until the sender chooses one.
    if (w !== null) {
      weigh(w)
      if (u !== null) change(Object.hasOwn(units, u) ? (u as Unit) : '')
    }
    if (tabs.includes(page as Tab)) go(page as Tab)
    init(true)
  }, [])
  useEffect(() => {
    if (detail && window.matchMedia('(max-width:790px)').matches) {
      const open = document.querySelector('.row[aria-expanded=true]')
      if (open && open.getBoundingClientRect().top > innerHeight * 0.48)
        open.scrollIntoView({ block: 'start' })
    }
  }, [detail])
  const search = params.toString()
  useEffect(() => {
    if (!ready) return
    const anchor =
      tab === 'guide' &&
      location.hash.startsWith('#mail-' + from + '-') &&
      document.getElementById(location.hash.slice(1))?.hasAttribute('data-mail-topic')
        ? location.hash
        : ''
    history.replaceState(null, '', '?' + search + anchor)
    try {
      const route = new URLSearchParams(search)
      route.delete('tab')
      localStorage.setItem('lastRoute', route.toString())
    } catch {}
  }, [ready, search, tab, from])
  useEffect(() => {
    expand('')
    select('all')
  }, [from, to, kind])
  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ url: location.href })
        return
      }
      await navigator.clipboard.writeText(location.href)
      copy(true)
      setTimeout(() => copy(false), 1700)
    } catch (error) {
      if ((error as Error).name !== 'AbortError') window.prompt(t('share'), location.href)
    }
  }
  function mode() {
    const name = dark ? 'light' : 'dark'
    theme(!dark)
    document.documentElement.dataset.theme = name
    try {
      localStorage.setItem('theme', name)
    } catch {}
  }
  const pickFrom = <AreaPicker lang={lang} code={from} set={setFrom} label={t('from')} />
  const pickTo = <AreaPicker lang={lang} code={to} set={setTo} label={t('to')} />
  const directory = (
    <button
      className="aslink"
      onClick={() => {
        go('guide')
        requestAnimationFrame(() =>
          document.querySelector('.address-tool')?.scrollIntoView({ block: 'start' }),
        )
      }}
    >
      {t('address')} · {region(to, lang)}
      <ChevronRight size={15} />
    </button>
  )
  const pay = from === 'JP' ? t('jpPay') : from === 'DE' ? t('dePay') : from === 'GB' ? t('gbPay') : ''
  const refURL = 'source' in area ? area.source : postal.register + '#page=' + area.page
  const guideStatus = result.error === 'suspended' ? 'suspended' : reviewDue ? 'ratesDue' : result.error
  const title = op?.operator || area.operator || ('mode' in area ? t(area.mode as Label) : '')
  return (
    <>
      <header>
        <div className="frame bar">
          <button className="brand" onClick={() => go('rates')}>
            <img alt="" src={base + '/mark.svg'} width="35" height="35" />
            PostAtlas
          </button>
          <nav>
            {tabs.map((key, i) => {
              const Icon = navIcons[i]
              return (
                <button
                  onClick={() => go(key)}
                  key={key}
                  aria-current={tab === key ? 'page' : undefined}
                >
                  <Icon size={19} />
                  {t(key)}
                  {tab === key && <span aria-hidden ref={navMarker} className="marker" />}
                </button>
              )
            })}
          </nav>
          <div className="settings">
            <label className="lang">
              <Globe size={17} />
              {languages[lang]}
              <ChevronDown size={14} />
              <select
                value={lang}
                aria-label={t('language')}
                onChange={(e) =>
                  location.assign(base + '/' + e.target.value.toLowerCase() + '/?' + search)
                }
              >
                {Object.entries(languages).map(([id, name]) => (
                  <option value={id} key={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="icon"
              aria-label={t('theme')}
              onClick={(event) => revealTheme(event.currentTarget, mode)}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
          </div>
        </div>
      </header>
      <main className="frame" aria-busy={!ready}>
        <div className="line heading">
          <h1 key={tab}>{t(tab)}</h1>
          {(tab === 'rates' || tab === 'guide') && (
            <button className="share" onClick={share}>
              {copied ? <Check size={16} /> : <Link2 size={16} />}
              {copied ? t('copied') : t('share')}
            </button>
          )}
        </div>
        {tab === 'rates' && (
          <>
            <section className="form">
              <div className="route">
                {pickFrom}
                <button
                  className="swap"
                  aria-label={t('swap')}
                  onClick={(event) => {
                    swapMotion(event.currentTarget)
                    setFrom(to)
                    setTo(from)
                  }}
                >
                  <ArrowLeftRight size={18} />
                </button>
                {pickTo}
              </div>
              <label className="field type">
                <span className="caption">{t('type')}</span>
                <span className="selected">
                  {card ? <Stamp size={18} /> : <Mail size={18} />}
                  <b>{t(kind)}</b>
                  <ChevronDown size={16} />
                </span>
                <select
                  aria-label={t('type')}
                  value={kind}
                  onChange={(e) => setKind(e.target.value as Kind)}
                >
                  <option value="letter">{t('letter')}</option>
                  <option value="card">{t('card')}</option>
                  {((from === 'CN' && to === 'CN') || kind === 'printed') && (
                    <option value="printed">{t('printed')}</option>
                  )}
                </select>
              </label>
              <div className="field weight">
                <span className="caption">{t('weight')}</span>
                {card ? (
                  <b>{t('flat')}</b>
                ) : (
                  <div className="selected">
                    <input
                      min="0"
                      step="any"
                      type="number"
                      inputMode="decimal"
                      aria-label={t('weight')}
                      value={Number.isFinite(parsedWeight) ? weight : ''}
                      onChange={(e) => weigh(e.target.value)}
                      placeholder="—"
                    />
                    <select
                      value={unit}
                      aria-label={unit ? t('weight') + ' · ' + unit : t('weight')}
                      aria-invalid={!unit}
                      onChange={(e) => change(e.target.value as Unit)}
                    >
                      {!unit && (
                        <option value="" disabled>
                          —
                        </option>
                      )}
                      {Object.keys(units).map((u) => (
                        <option key={u}>{u}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </section>
            <div className="line sub">
              {op ? (
                <span>
                  {op.operator} · {op.currency}
                  <label className="currency">
                    <select
                      aria-label={t('reference')}
                      value={fx}
                      onChange={(e) => {
                        setFx(e.target.value)
                        try {
                          localStorage.setItem('fx', e.target.value)
                        } catch {}
                      }}
                    >
                      <option value="">{t('reference')}</option>
                      {currencies.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                </span>
              ) : (
                <span />
              )}
              {!card && (
                <div className="quick">
                  {[20, 50, 100].map((g) => (
                    <button
                      key={g}
                      aria-pressed={grams === g}
                      onClick={() => {
                        weigh(String(g))
                        change('g')
                      }}
                    >
                      {g} g
                    </button>
                  ))}
                  <button aria-pressed={tiered} onClick={() => weigh('')}>
                    {t('table')}
                  </button>
                </div>
              )}
            </div>
            {ready && jpEditor}
            {(!ready || !result.error) && (
              <div className="filters">
                {filters.map((f) => (
                  <button aria-pressed={filter === f} key={f} onClick={() => select(f)}>
                    {t(f)}
                    {filter === f && <span aria-hidden ref={rateMarker} className="marker" />}
                  </button>
                ))}
              </div>
            )}
            {cnPrinted && rows.length > 0 && <p>{t('cnPrintedArea')}</p>}
            {doDomestic && rows.length > 0 && <p>{t('doDomesticCheck')}</p>}
            {ready && ngWindow && (rows.length > 0 || ngWeightGap) && (
              <p>{t(from === to ? 'ngCounter' : 'ngForeign')}</p>
            )}
            {ready && from === 'ZA' && rows.length > 0 && (
              <p>
                {t(card ? 'zaBareCard' : 'zaEnvelope')} · {rows[0].format}
                {rows[0].limit && ' · ≤ ' + displayBand(from, rows[0].limit, lang).label}
              </p>
            )}
            {!ready ? (
              // Reserve the default layout without baking prices or a date-sensitive
              // empty state into the offline shell. Keep inputs mounted across hydration.
              <div className="results" aria-hidden="true">
                <div className="legend" />
                {[0, 1, 2].map((i) => (
                  <div key={i} className="row" />
                ))}
              </div>
            ) : reference && !rows.length ? null : result.error || !rows.length ? (
              <div className="missing" role="status">
                <h2>
                  {t(
                    reviewDue
                      ? 'ratesDue'
                      : printedGap
                        ? 'cnPrintedWindow'
                        : ngWeightGap
                          ? 'ngWeightGap'
                          : result.error === 'invalid' && incompleteEnvelope
                            ? 'invalidEnvelope'
                            : result.error || 'empty',
                  )}
                </h2>
                {reviewDue && op && (
                  <Link
                    url={cnPrinted ? cnGuide.domestic : from === to ? op.domestic : op.international}
                    title={t('source')}
                  />
                )}
                {result.error === 'suspended' && (from === 'GB' || from === 'CZ') && (
                  <Link url={availability[from].source} title={t('serviceNotice')} />
                )}
                <button className="aslink" onClick={() => go('guide')}>
                  {title} <ChevronRight size={15} />
                </button>{' '}
                {directory}
              </div>
            ) : tiered ? (
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      <th>{t(ngLetter ? 'weight' : 'upTo')}</th>
                      {rows.map((r) => (
                        <th key={r.service}>{serviceTitle(r.service)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {bands(from, to, undefined, now, kind).map((g) => {
                      const prices = new Map(
                        ratesFor(g)
                          .rows.filter((row) => matches(row, filter))
                          .map((row) => [row.service, row.price]),
                      )
                      if (!rows.some((row) => prices.has(row.service))) return null
                      const cap = displayBand(from, g, lang)
                      return (
                        <tr key={g}>
                          <th>
                            <button
                              onClick={() => {
                                weigh(cap.value)
                                change(cap.unit)
                              }}
                            >
                              {ngLetter && ngRange(g)}
                              {cap.label} <ChevronRight size={13} />
                            </button>
                          </th>
                          {rows.map(({ service }) => {
                            const price = prices.get(service)
                            return <td key={service}>{price === undefined ? '—' : amount(price)}</td>
                          })}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <section className="results">
                <div className="grid legend">
                  {(['services', 'trace', 'method', 'price'] as const).map((k) => (
                    <span key={k}>{t(k)}</span>
                  ))}
                </div>
                {rows.map((r) => {
                  const active = detail === r.service
                  const name: Label =
                    card && r.service === 'plain'
                      ? 'card'
                      : card && r.service === 'air'
                        ? 'airCard'
                        : card && r.service === 'sea'
                          ? 'seaCard'
                          : ['CN', 'TW', 'JP'].includes(from) &&
                              to !== from &&
                              r.service === 'registered'
                            ? 'airReg'
                            : r.service
                  const title = serviceTitle(name)
                  const converted = op && exchange(op.currency, fx, r.price, lang, referenceRates)
                  return (
                    <Fragment key={r.service}>
                      <button
                        className="grid row"
                        aria-expanded={active}
                        onClick={() => expand(active ? '' : r.service)}
                      >
                        <span className="service">
                          <strong>{title}</strong>
                          {r.original && r.original !== title && <small>{r.original}</small>}
                        </span>
                        <span className="proof">{t(r.proof)}</span>
                        <span className="method">{t(r.method)}</span>
                        <bdi className="amount" key={[from, to, kind, r.price, fx].join('-')}>
                          {amount(r.price)}
                          {converted && <small>≈ {converted.display}</small>}
                        </bdi>
                        <ChevronDown className="chevron" size={17} />
                      </button>
                      {active && op && (
                        <div className="details">
                          <div>
                            <h3>{t('method')}</h3>
                            <p>
                              {r.service === 'air' || name === 'airReg' ? t('airMark') + ' ' : ''}
                              {t(
                                cnPrinted
                                  ? 'cnInspect'
                                  : r.method === 'box'
                                    ? 'stepBox'
                                    : r.method === 'label'
                                      ? 'stepLabel'
                                      : 'stepDesk',
                              )}
                            </p>
                            {pay && <p>{pay}</p>}
                            {from === 'TW' && r.method === 'box' && kind === 'letter' && (
                              <p>{t(from === to ? 'greenBox' : 'redBox')}</p>
                            )}
                            <button className="aslink" onClick={() => go('guide')}>
                              {t('guide')}
                              <ChevronRight size={14} />
                            </button>
                          </div>
                          <div>
                            <h3>{t('format')}</h3>
                            <p>
                              {r.format ||
                                t(
                                  cnPrinted
                                    ? 'printed'
                                    : card
                                      ? 'card'
                                      : ngLetter
                                        ? 'letter'
                                        : 'standardSize',
                                )}
                              {r.limit &&
                                ' · ' +
                                  (ngLetter ? ngRange(r.limit) : '≤ ') +
                                  displayBand(from, r.limit, lang).label}
                            </p>
                            {r.limit && (
                              <p>
                                {t('room')} · {Math.floor(Math.max(0, r.limit - grams) * 100) / 100} g
                              </p>
                            )}
                            {r.days && (
                              <p>
                                {t('timing')} · {r.days} {t('days')}
                              </p>
                            )}
                            {r.extra > 0 && (
                              <p>
                                {t('base')} {amount(r.price - r.extra)} + {t(ngLetter ? 'vat' : 'fee')}{' '}
                                {amount(r.extra)}
                              </p>
                            )}
                            <div className="sources">
                              <Link url={r.source} title={t('source')} />
                              {r.extraSource && (
                                <Link
                                  url={r.extraSource}
                                  title={t(ngLetter ? 'calculator' : 'conditions')}
                                />
                              )}
                            </div>
                            {converted && (
                              <small>
                                {t('fxDate')} · {converted.date}
                              </small>
                            )}
                            <small>
                              {t('checked')} · {op.checked}
                            </small>
                          </div>
                        </div>
                      )}
                    </Fragment>
                  )
                })}
              </section>
            )}
            {ready && reference && op && (
              <section className="tariff-reference" aria-label={t('tariffReference')}>
                <h2>{t('tariffReference')}</h2>
                {reference.items.map(({ service, minor, formula }) => {
                  const converted =
                    minor !== null && exchange(op.currency, fx, minor, lang, referenceRates)
                  return (
                    <div key={service} className="line">
                      <div>
                        {t(service)}
                        {formula && (
                          <small>
                            ≤ {reference.firstGrams} g {amount(formula.first)} · +{amount(formula.step)}{' '}
                            {t('perStep').replace('{step}', String(reference.stepGrams))}
                          </small>
                        )}
                      </div>
                      {minor !== null && (
                        <bdi>
                          {amount(minor)}
                          {converted && <small>≈ {converted.display}</small>}
                        </bdi>
                      )}
                    </div>
                  )
                })}
                <div className="sources">
                  <Link url={reference.source} title={t('source')} />
                  <small>
                    {t('published')} · {reference.published}
                  </small>
                  <small>
                    {t('checked')} · {reference.checked}
                  </small>
                </div>
              </section>
            )}
            <div className="endlinks">
              {directory}
              <button onClick={() => go('tools')}>
                {t('estimate')}
                <ChevronRight size={15} />
              </button>
            </div>
          </>
        )}
        {tab === 'guide' && (
          <>
            <section className="route">
              {pickFrom}
              {pickTo}
            </section>
            <GuideDirectory lang={lang} from={from} search={search} choose={setFrom} />
            <div className="guide country-guide">
              <h2>{title}</h2>
              {pay && <p>{pay}</p>}
              {from === 'TW' && kind === 'letter' && <p>{t(from === to ? 'greenBox' : 'redBox')}</p>}
              {'mode' in area && area.mode === 'special' && <p>{t('special')}</p>}
              {op && (
                <div className="letter-actions">
                  {from === 'CN' && (
                    <button
                      onClick={() => {
                        setTo(from)
                        setKind('printed')
                        go('rates')
                      }}
                    >
                      {t('cnPrintedAction')}
                      <ChevronRight size={15} />
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setTo(from)
                      if (kind === 'printed') setKind('letter')
                      go('rates')
                    }}
                  >
                    {t('domestic')}
                    <ChevronRight size={15} />
                  </button>
                  {to !== from && (
                    <button
                      onClick={() => {
                        if (kind === 'printed') setKind('letter')
                        go('rates')
                      }}
                    >
                      {t('foreign')}
                      <ChevronRight size={15} />
                    </button>
                  )}
                </div>
              )}
              <DetailedGuide lang={lang} from={from} to={to} kind={kind} status={guideStatus} />
              <StarterGuide
                lang={lang}
                from={from}
                to={to}
                kind={kind}
                status={guideStatus}
                onRates={() => {
                  select('all')
                  go('rates')
                }}
              />
              {from === 'JP' && to !== 'JP' && (
                <JapanGuide
                  key={to}
                  lang={lang}
                  to={to}
                  expanded={card}
                  onRates={() => {
                    setKind('card')
                    select('all')
                    expand('')
                    go('rates')
                  }}
                />
              )}
              {from === 'CN' && (
                <ChinaGuide
                  lang={lang}
                  to={to}
                  kind={kind}
                  suspended={result.error === 'suspended'}
                  onRates={() => go('rates')}
                />
              )}
              <SenderNotes
                lang={lang}
                from={from}
                to={to}
                kind={kind}
                suspended={result.error === 'suspended'}
              />
              <CounterCard
                from={from}
                to={to}
                kind={kind}
                setKind={setKind}
                lang={lang}
                service={rows.find((row) => row.service === detail)?.service}
                suspended={result.error === 'suspended'}
              />
              {from === 'CN' && (
                <details className="goods-guide">
                  <summary>{t('cnMailGoods')}</summary>
                  <p>{t('cnGoodsHelp')}</p>
                  <Link url={cnGuide.quote} title={t('cnQuote')} />
                  <Link url={cnGuide.packet} title={t('cnPacket')} />
                  <Link url={cnGuide.parcel} title={t('cnParcel')} />
                  <Link url={cnGuide.ems} title={t('cnEms')} />
                  <Link url={cnGuide.courier} title={t('cnCourier')} />
                  <p>{t('cnGoodsNotice')}</p>
                  <Link url={cnGuide.notice} title={t('cnRegistrationNotice')} />
                  <small>
                    {t('checked')} · {cnGuide.checked}
                  </small>
                </details>
              )}
              <details>
                <summary>{t('evidence')}</summary>
                <Link url={refURL} title={title} />
                {op && (
                  <>
                    {from === 'CN' && <Link url={cnGuide.domestic} title={t('cnPrintedAction')} />}
                    <Link url={op.domestic} title={t('domestic')} />
                    <Link url={op.international} title={t('foreign')} />
                    {'buy' in op && <Link url={op.buy} title={t('pay')} />}
                  </>
                )}
              </details>
            </div>
            <Envelope key={to} from={from} to={to} lang={lang} kind={kind} />
          </>
        )}
        {tab === 'track' && <TrackingPanel lang={lang} from={from} to={to} />}
        {tab === 'tools' && (
          <>
            <section>
              <div className="line">
                <h2>{t('estimate')}</h2>
                {directory}
              </div>
              <div className="calc">
                {(
                  [
                    [t('paper'), sheets, paper],
                    [t('gsm') + ' (g/m²)', gsm, paperWeight],
                    [t('envelope') + ' (g)', env, envelope],
                  ] as const
                ).map(([name, value, set]) => (
                  <label key={name} className="field">
                    <span className="caption">{name}</span>
                    <input type="number" min="0" value={value} onChange={(e) => set(e.target.value)} />
                  </label>
                ))}
              </div>
              <div className="line">
                <strong>
                  {t('total')} · {estimated} g
                </strong>
                <button
                  disabled={estimated <= 0 || !isFinite(estimated)}
                  className="apply"
                  onClick={() => {
                    weigh(String(estimated))
                    change('g')
                    if (kind !== 'printed') setKind('letter')
                    go('rates')
                  }}
                >
                  {t('apply')}
                  <ChevronRight size={16} />
                </button>
              </div>
            </section>
            <ToolsPanel
              lang={lang}
              from={from}
              to={to}
              kind={kind}
              currency={op?.currency || 'USD'}
              jpEditor={jpEditor}
              quotedMinor={
                (isJapanLetter || isGermanLetter) && tiered
                  ? undefined
                  : (rows.find((r) => r.service === detail)?.price ?? rows[0]?.price)
              }
            />
          </>
        )}
      </main>
    </>
  )
}

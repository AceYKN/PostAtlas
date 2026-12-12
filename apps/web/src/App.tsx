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
  quote,
  origin,
  operators,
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
function matches(row: Row, f: Filter) {
  if (f === 'box') return ['label', 'box'].includes(row.method)
  if (f === 'registered') return ['registered', 'simple', 'drop'].includes(row.service)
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
    [unit, change] = useState<Unit>('g')
  const [filter, select] = useState<Filter>('all'),
    [detail, expand] = useState(''),
    [copied, copy] = useState(false),
    [dark, theme] = useState(false)
  const [sheets, paper] = useState('2'),
    [gsm, paperWeight] = useState('80'),
    [env, envelope] = useState('5')
  const [ready, init] = useState(false)
  const grams = Number(weight) * units[unit]
  const card = kind === 'card',
    tiered = !card && !weight
  const estimated =
    Math.ceil((Math.max(0, +sheets) * Math.max(0, +gsm) * 0.21 * 0.297 + Math.max(0, +env)) * 10) / 10
  const op = origin(from) ? operators[from] : undefined
  const result = quote(from, to, kind, tiered ? 1 : grams)
  const rows = result.rows.filter((r) => matches(r, filter))
  const amount = (value: number) => (origin(from) ? priceLabel(value, from, lang) : '')
  const address = areas[to as keyof typeof areas]
  const params = new URLSearchParams({ from, to, kind, w: weight, unit, tab })
  useEffect(() => {
    theme(document.documentElement.dataset.theme === 'dark')
    let p = new URLSearchParams(location.search)
    try {
      if (!p.size) p = new URLSearchParams(localStorage.getItem('lastRoute') || '')
    } catch {}
    const a = p.get('from') || '',
      b = p.get('to') || '',
      type = p.get('kind'),
      u = p.get('unit') || '',
      w = p.get('w'),
      page = p.get('tab')
    if (Object.hasOwn(areas, a)) setFrom(a)
    if (Object.hasOwn(areas, b)) setTo(b)
    if (type === 'card') setKind(type)
    if (Object.hasOwn(units, u)) change(u as Unit)
    if (w !== null && /^\d{0,7}(\.\d{1,6})?$/.test(w)) weigh(w)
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
    history.replaceState(null, '', '?' + search)
    try {
      const route = new URLSearchParams(search)
      route.delete('tab')
      localStorage.setItem('lastRoute', route.toString())
    } catch {}
  }, [ready, search])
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
    <Link
      url={
        address
          ? 'https://www.upu.int/UPU/media/upu/PostalEntitiesFiles/addressingUnit/' + address + 'En.pdf'
          : 'https://www.upu.int/en/Postal-Solutions/Programmes-Services/Addressing-Solutions'
      }
      title={address ? t('address') + ' · ' + region(to, lang) : t('addressList')}
    />
  )
  const pay = from === 'JP' ? t('jpPay') : from === 'DE' ? t('dePay') : t('gbPay')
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
            <button className="icon" aria-label={t('theme')} onClick={mode}>
              {dark ? <Sun /> : <Moon />}
            </button>
          </div>
        </div>
      </header>
      <main className="frame">
        <div className="line heading">
          <h1>{t(tab)}</h1>
          {tab === 'rates' && (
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
                  onClick={() => {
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
                      value={weight}
                      onChange={(e) => weigh(e.target.value)}
                      placeholder="—"
                    />
                    <select
                      value={unit}
                      aria-label={t('weight') + ' · ' + unit}
                      onChange={(e) => change(e.target.value as Unit)}
                    >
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
            {!result.error && (
              <div className="filters">
                {filters.map((f) => (
                  <button aria-pressed={filter === f} key={f} onClick={() => select(f)}>
                    {t(f)}
                  </button>
                ))}
              </div>
            )}
            {result.error || !rows.length ? (
              <div className="missing" role="status">
                <h2>{t(result.error || 'empty')}</h2>
                {op && (
                  <Link url={from === to ? op.domestic : op.international} title={op.operator} />
                )}{' '}
                {directory}
              </div>
            ) : tiered ? (
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      <th>{t('upTo')}</th>
                      {rows.map((r) => (
                        <th key={r.service}>{t(r.service)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {bands(from, to).map((g) => (
                      <tr key={g}>
                        <th>
                          <button
                            onClick={() => {
                              weigh(String(g))
                              change('g')
                            }}
                          >
                            {g} g <ChevronRight size={13} />
                          </button>
                        </th>
                        {quote(from, to, kind, g)
                          .rows.filter((r) => matches(r, filter))
                          .sort(
                            (a, b) =>
                              rows.findIndex((x) => x.service === a.service) -
                              rows.findIndex((x) => x.service === b.service),
                          )
                          .map((r) => (
                            <td key={r.service}>{amount(r.price)}</td>
                          ))}
                      </tr>
                    ))}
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
                          : from === 'JP' && to !== 'JP' && r.service === 'registered'
                            ? 'airReg'
                            : r.service
                  const title = t(name)
                  return (
                    <Fragment key={r.service}>
                      <button
                        className="grid row"
                        aria-expanded={active}
                        onClick={() => expand(active ? '' : r.service)}
                      >
                        <span className="service">
                          <strong>{title}</strong>
                          {r.original !== title && <small>{r.original}</small>}
                        </span>
                        <span className="proof">{t(r.proof)}</span>
                        <span className="method">{t(r.method)}</span>
                        <bdi className="amount">{amount(r.price)}</bdi>
                        <ChevronDown className="chevron" size={17} />
                      </button>
                      {active && op && (
                        <div className="details">
                          <div>
                            <h3>{t('method')}</h3>
                            <p>
                              {r.service === 'air' || name === 'airReg' ? t('airMark') + ' ' : ''}
                              {t(
                                r.method === 'box'
                                  ? 'stepBox'
                                  : r.method === 'label'
                                    ? 'stepLabel'
                                    : 'stepDesk',
                              )}
                            </p>
                            <p>{pay}</p>
                            <Link url={op.buy} title={t('pay')} />
                          </div>
                          <div>
                            <h3>{t('format')}</h3>
                            <p>
                              {r.format || t('card')}
                              {r.limit && ' · ≤ ' + r.limit + ' g'}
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
                                {t('base')} {amount(r.price - r.extra)} + {t('fee')} {amount(r.extra)}
                              </p>
                            )}
                            <div className="sources">
                              <Link url={r.source} title={t('source')} />
                              {r.extraSource && <Link url={r.extraSource} title={t('conditions')} />}
                            </div>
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
            <div className="guide">
              {op && (
                <>
                  <h2>{op.operator}</h2>
                  <p>{pay}</p>
                  <Link url={op.buy} title={t('pay')} />
                  <Link url={op.domestic} title={t('domestic')} />
                  <Link url={op.international} title={t('foreign')} />
                </>
              )}
              {directory}
            </div>
          </>
        )}
        {tab === 'track' && (
          <div className="guide">
            {Object.values(operators).map((o) => (
              <Link key={o.code} url={o.tracking} title={region(o.code, lang) + ' · ' + o.operator} />
            ))}
          </div>
        )}
        {tab === 'tools' && (
          <section>
            <h2>{t('estimate')}</h2>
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
                  setKind('letter')
                  go('rates')
                }}
              >
                {t('apply')}
                <ChevronRight size={16} />
              </button>
            </div>
          </section>
        )}
      </main>
    </>
  )
}

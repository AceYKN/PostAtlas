import { useMemo, useRef, useState } from 'react'
import { ArrowUpRight, BookOpen, Check, ChevronRight, Search, X } from 'lucide-react'
import type { Kind } from '../../calculator'
import { translate, type Locale } from '../../i18n'
import { region, searchTokens, normalize } from '../AreaPicker'
import { guideTitle } from '../DetailedGuide'
import { PhraseDisplay } from '../CounterCard'
import { ui, phrases } from '../CounterCard/messages'
import card from '../CounterCard/style.module.css'
import data from '../guide-data.json'
import { words } from './copy'
import { questions, extraQuestions } from './questions'
import style from './style.module.css'

type Prose = {
  language: string
  meaning: string
  stamp: string
  mail: string
  tips?: string
}
type Entry = Prose & {
  code: string
  operator: string
  lang: string
  phrase: string
  phrases?: { phrase: string; lang?: string; meaning: string; enMeaning?: string }[]
  sources: { url: string; label: string }[]
  anecdote?: { text: string; url: string; enText?: string }
  en: Prose
  checked: string
  review: string
}
const records: Entry[] = data
const guides = new Map(records.filter((e) => e.review === 'reviewed').map((e) => [e.code, e]))
const catalogue = [
  { code: 'CN', operator: '中国邮政 China Post' },
  { code: 'JP', operator: '日本郵便 Japan Post' },
  ...guides.values(),
]

type BrowseProps = { lang: Locale; from: string; search: string; choose: (code: string) => void }

export function GuideDirectory({ lang, from, search, choose }: BrowseProps) {
  const text = (id: keyof typeof words) => words[id][lang]
  const dialog = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const options = useMemo(
    () =>
      open
        ? catalogue
            .map(({ code, operator }) => ({
              code,
              operator,
              name: region(code, lang),
              tokens: searchTokens(code) + ' ' + normalize(operator),
            }))
            .sort((a, b) => a.name.localeCompare(b.name, lang))
        : [],
    [open, lang],
  )
  const key = normalize(query)
  const hits = key
    ? options
        .filter((o) => o.tokens.includes(key))
        .sort((a, b) => Number(b.code.toLowerCase() === key) - Number(a.code.toLowerCase() === key))
    : options
  function href(code: string) {
    const params = new URLSearchParams(search)
    params.set('from', code)
    return '?' + params
  }
  function select(code: string) {
    dialog.current?.close()
    choose(code)
  }
  return (
    <div className={style.directory}>
      <button
        type="button"
        className={style.open}
        aria-haspopup="dialog"
        onClick={() => {
          setQuery('')
          setOpen(true)
          dialog.current?.showModal()
          dialog.current?.querySelector('input')?.focus()
        }}
      >
        <BookOpen size={17} aria-hidden />
        <span>
          {text('library')} · {catalogue.length} {text('count')}
        </span>
        <ChevronRight size={16} aria-hidden />
      </button>
      <dialog ref={dialog} aria-label={text('library')} onClose={() => setOpen(false)}>
        <div className="dialogBody">
          <div className="line">
            <h2>{text('library')}</h2>
            <button
              type="button"
              className="icon"
              onClick={() => dialog.current?.close()}
              aria-label={translate(lang)('close')}
            >
              <X />
            </button>
          </div>
          <label className="finder">
            <Search size={19} aria-hidden />
            <input
              type="search"
              autoFocus
              aria-label={text('search')}
              placeholder={text('search')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return
                if (e.key === 'Enter') {
                  e.preventDefault()
                  if (hits.length) select(hits[0].code)
                } else if (e.key === 'ArrowDown') {
                  e.preventDefault()
                  dialog.current?.querySelector<HTMLAnchorElement>('li a')?.focus()
                }
              }}
            />
          </label>
          {!hits.length && <p role="status">{text('none')}</p>}
          <ul
            className="list"
            onKeyDown={(e) => {
              if (
                !(e.target instanceof HTMLAnchorElement) ||
                (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')
              )
                return
              e.preventDefault()
              const li = e.target.closest('li')
              const next = e.key === 'ArrowDown' ? li?.nextElementSibling : li?.previousElementSibling
              if (next) next.querySelector('a')?.focus()
              else if (e.key === 'ArrowUp') dialog.current?.querySelector('input')?.focus()
            }}
          >
            {hits.map(({ code, name, operator }) => (
              <li key={code}>
                <a
                  href={href(code)}
                  data-origin={code}
                  aria-current={from === code ? 'page' : undefined}
                  onClick={(e) => {
                    if (e.button !== 0 || e.metaKey || e.altKey || e.ctrlKey || e.shiftKey) return
                    e.preventDefault()
                    select(code)
                  }}
                >
                  <small>{code}</small>
                  <span>
                    {name}
                    {guideTitle(code, lang) && <small> · {guideTitle(code, lang)}</small>}
                    <bdi dir="auto">{operator}</bdi>
                  </span>
                  {from === code && <Check size={16} aria-hidden />}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </div>
  )
}

type Props = {
  lang: Locale
  from: string
  to: string
  kind: Kind
  status?: 'suspended' | 'ratesDue' | 'unpriced' | 'invalid' | 'outside'
  onRates: () => void
}

export function StarterGuide(props: Props) {
  const entry = guides.get(props.from)
  if (!entry) return null
  return (
    <Guide {...props} key={[props.from, props.to, props.kind, props.status].join('/')} entry={entry} />
  )
}

function Guide({ lang, from, to, kind, status, onRates, entry }: Props & { entry: Entry }) {
  const [body, setBody] = useState<'zh-CN' | 'en'>(lang.startsWith('zh') ? 'zh-CN' : 'en')
  const t = translate(lang)
  const word = (id: keyof typeof words) => words[id][lang]
  const content = body === 'en' ? entry.en : entry
  const stop = status === 'suspended' || kind === 'printed'
  const steps = (
    <ol start={2}>
      <li>
        <h3>{word('stamp')}</h3>
        <p lang={body}>{content.stamp}</p>
        <p>{word('pay')}</p>
      </li>
      <li>
        <h3>{word('mail')}</h3>
        <p lang={body}>{content.mail}</p>
        <p>{word('finish')}</p>
        {content.tips && <p lang={body}>{content.tips}</p>}
      </li>
    </ol>
  )
  const note = entry.anecdote
  return (
    <section className={style.guide} data-starter={from} aria-label={word('start')}>
      <div className={style.line}>
        <h3>{word('start')}</h3>
        {!stop && (
          <select
            aria-label={word('body')}
            value={body}
            onChange={(e) => setBody(e.target.value === 'en' ? 'en' : 'zh-CN')}
          >
            <option value="zh-CN" lang="zh-CN">
              简体中文
            </option>
            <option value="en" lang="en">
              English
            </option>
          </select>
        )}
      </div>
      <p className={style.route}>
        {word('quote')} · {region(from, lang)} → {region(to, lang)} · {t(kind)}
      </p>
      {status && (
        <p role="status">
          <strong>{t(status)}</strong>
          {!stop && ' · ' + word('confirm')}
        </p>
      )}
      {kind === 'printed' && <p>{word('paperOnly')}</p>}
      {!stop && (
        <>
          <ol>
            <li>
              <h3>{word('setup')}</h3>
              <p>{word(from === to ? 'domestic' : 'address')}</p>
              <button
                type="button"
                className="aslink"
                onClick={() => {
                  const section = document.querySelector<HTMLElement>('.address-tool')
                  if (section) {
                    section.tabIndex = -1
                    section.focus({ preventScroll: true })
                    section.scrollIntoView({ block: 'start' })
                  }
                }}
              >
                {t('address')} · {region(to, lang)} <ChevronRight size={16} aria-hidden />
              </button>
              <p>{word('ask')}</p>
              <p>{word('scope')}</p>
              {!status && (
                <button type="button" className="aslink" onClick={onRates}>
                  {t('rates')}
                  <ChevronRight size={16} aria-hidden />
                </button>
              )}
            </li>
          </ol>
          <LocalCard entry={entry} body={body} lang={lang} to={to} />
          {status ? (
            <details data-after-check>
              <summary>{word('after')}</summary>
              {steps}
            </details>
          ) : (
            steps
          )}
        </>
      )}
      <section className={style.sources} aria-label={word('official')}>
        <h3>
          {word('official')} · <bdi dir="auto">{entry.operator}</bdi>
        </h3>
        <small>
          {t('checked')} ·{' '}
          <time dateTime={entry.checked}>
            {new Date(entry.checked).toLocaleDateString(lang, { timeZone: 'UTC' })}
          </time>
        </small>
        {entry.sources.map((link) => (
          <a key={link.url} href={link.url} target="_blank" rel="noreferrer">
            <bdi dir="auto">{link.label}</bdi>
            <ArrowUpRight size={16} aria-hidden />
          </a>
        ))}
      </section>
      {!stop && note && (
        <aside aria-label={word('community')}>
          <a href={note.url} target="_blank" rel="noreferrer">
            {word('community')} · {new URL(note.url).hostname}
            <ArrowUpRight size={16} aria-hidden />
          </a>
          <p lang={body === 'en' && note.enText ? 'en' : 'zh-CN'}>
            {body === 'en' && note.enText ? note.enText : note.text}
          </p>
        </aside>
      )}
    </section>
  )
}

function LocalCard({
  entry,
  lang,
  body,
  to,
}: {
  entry: Entry
  lang: Locale
  body: 'en' | 'zh-CN'
  to: string
}) {
  const [index, setIndex] = useState(0)
  const baseLang = entry.lang.split('-')[0]
  const general = questions[baseLang]
  const more = extraQuestions[baseLang]
  const opts = [
    ...(general
      ? (['quote', 'pay'] as const).map((topic, i) => ({
          original: general[i],
          title: phrases[topic].label[lang],
          local: entry.lang,
          translation: phrases[topic].text[lang],
          translationLang: lang,
          example: false,
        }))
      : []),
    ...[{ ...entry, enMeaning: entry.en.meaning }, ...(entry.phrases || [])].map((p, i) => ({
      original: p.phrase,
      title:
        words.sample[lang] +
        ' ' +
        (i + 1) +
        ' · ' +
        new Intl.DisplayNames(lang, { type: 'language' }).of(p.lang || entry.lang),
      local: p.lang || entry.lang,
      translation: body === 'en' && p.enMeaning ? p.enMeaning : p.meaning,
      translationLang: body === 'en' && p.enMeaning ? 'en' : 'zh-CN',
      example: true,
    })),
    ...(more
      ? (['address', 'total', 'post', 'receipt'] as const).map((topic, i) => ({
          original: more[i],
          title: phrases[topic].label[lang],
          local: entry.lang,
          translation: phrases[topic].text[lang],
          translationLang: lang,
          example: false,
        }))
      : []),
  ]
  const count = opts.length
  const { original, local, translation, translationLang, example } = opts[index]
  const arrow = /^(ar|ur|he)(-|$)/.test(local) ? ' ← ' : ' → '
  const route = example ? '' : region(entry.code, local) + arrow + region(to, local)
  return (
    <section className={card.card} aria-label={ui.title[lang]}>
      <div className={card.head}>
        <h3>{ui.title[lang]}</h3>
        <div className={card.choices}>
          <select
            aria-label={ui.topic[lang]}
            value={index}
            onChange={(e) => setIndex(e.target.selectedIndex)}
          >
            {opts.map((o, i) => (
              <option key={i} value={i}>
                {o.title}
              </option>
            ))}
          </select>
        </div>
      </div>
      <p lang={body}>{(body === 'en' ? entry.en : entry).language}</p>
      <PhraseDisplay
        lang={lang}
        local={local}
        language={new Intl.DisplayNames(lang, { type: 'language' }).of(local) || local}
        original={original}
        route={route}
        count={count}
        index={index}
        move={(by) => setIndex((i) => (i + count + by) % count)}
        translation={translation === original ? undefined : translation}
        translationLang={translationLang}
      />
    </section>
  )
}

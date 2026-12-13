import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, ChevronDown } from 'lucide-react'
import type { Kind } from '../../calculator'
import { type Locale, translate } from '../../i18n'
import { region } from '../AreaPicker'
import { words } from '../StarterGuide/copy'
import records from '../detailed-guides.json'
import style from './style.module.css'

type Section = {
  id: string
  title: string
  enTitle: string
  steps: { zh: string; en: string; local?: string; lang?: string }[]
  sources: { label: string; url: string }[]
}
type Article = { code: string; checked: string; review: string; sections: Section[] }
const articles: Article[] = records
const guides = new Map(articles.filter((a) => a.review === 'reviewed').map((a) => [a.code, a]))
const title: Record<Locale, string> = {
  'zh-CN': '国际寄件详解',
  'zh-TW': '國際寄件詳解',
  en: 'Sending abroad, step by step',
  ja: '海外発送の手順',
  de: 'Auslandsversand Schritt für Schritt',
}
export function guideTitle(code: string, lang: Locale) {
  return guides.has(code) ? title[lang] : ''
}

type Props = {
  from: string
  to: string
  lang: Locale
  kind: Kind
  status?: 'unpriced' | 'outside' | 'invalid' | 'ratesDue' | 'suspended'
}
export default function DetailedGuide(props: Props) {
  const { from, to, status, kind } = props
  const article = guides.get(from)
  if (!article || from === to || status === 'suspended' || kind === 'printed') return null
  if (from === 'CN' && ['MO', 'HK', 'TW'].includes(to)) return null
  return <Reader {...props} key={[from, to, kind, status].join('/')} article={article} />
}

function Reader({ article, lang, to, status }: Props & { article: Article }) {
  const t = translate(lang)
  const pref = 'mail-' + article.code + '-'
  const [body, setBody] = useState<'zh-CN' | 'en'>(lang.startsWith('zh') ? 'zh-CN' : 'en')
  const [open, setOpen] = useState('')
  const gate = useRef<HTMLDetailsElement>(null)
  const isEnglish = body === 'en'

  // Only an existing topic can be restored. A link never passes the service check.
  useEffect(() => {
    function restore() {
      const topic = article.sections.find((s) => '#' + pref + s.id === location.hash)
      setOpen(topic?.id || '')
      if (topic) {
        const target =
          gate.current && !gate.current.open ? gate.current : document.getElementById(pref + topic.id)
        target?.scrollIntoView({ block: 'start' })
      }
    }
    restore()
    window.addEventListener('hashchange', restore)
    return () => window.removeEventListener('hashchange', restore)
  }, [article, pref])

  function show(id: string) {
    const next = open === id ? '' : id
    setOpen(next)
    history.replaceState(null, '', location.pathname + location.search + (next ? '#' + pref + id : ''))
    if (next)
      requestAnimationFrame(() =>
        document.getElementById(pref + next)?.scrollIntoView({ block: 'nearest' }),
      )
  }

  const chapters = article.sections.map((item, i) => {
    const id = pref + item.id
    const active = open === item.id
    return (
      <div className={style.row} key={item.id}>
        <button
          type="button"
          data-mail-topic={item.id}
          id={id}
          aria-controls={id + '-body'}
          aria-expanded={active}
          onClick={() => show(item.id)}
        >
          <span aria-hidden>{String(i + 1).padStart(2, '0')}</span>
          <bdi lang={body}>{isEnglish ? item.enTitle : item.title}</bdi>
          <ChevronDown size={17} aria-hidden />
        </button>
        <div id={id + '-body'} hidden={!active} className={style.body}>
          <ol lang={body}>
            {item.steps.map((step, number) => {
              const sentence = isEnglish ? step.en : step.zh
              return (
                <li key={number}>
                  {step.local && (
                    <p lang={step.lang} dir="auto">
                      {step.local}
                    </p>
                  )}
                  {sentence !== step.local && sentence}
                </li>
              )
            })}
          </ol>
          <div className={style.docs}>
            {item.sources.map(({ url, label }) => (
              <a key={url} href={url} target="_blank" rel="noreferrer">
                <bdi dir="auto">{label}</bdi>
                <ArrowUpRight size={15} aria-hidden />
              </a>
            ))}
          </div>
        </div>
      </div>
    )
  })

  return (
    <section aria-label={title[lang]} className={style.article} data-detailed={article.code}>
      <div className={style.head}>
        <h3>{title[lang]}</h3>
        <select
          aria-label={title[lang] + ' · ' + words.body[lang]}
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
      </div>
      <small>
        {region(article.code, lang)} → {region(to, lang)} · {t('checked')}{' '}
        <time dateTime={article.checked}>
          {new Date(article.checked).toLocaleDateString(lang, { timeZone: 'UTC' })}
        </time>
      </small>
      {status ? (
        <>
          <p>
            {t(status)} · {words.confirm[lang]}
          </p>
          <details
            ref={gate}
            data-check-service
            onToggle={(e) => {
              if (e.currentTarget.open && open)
                document.getElementById(pref + open)?.scrollIntoView({ block: 'start' })
            }}
          >
            <summary>{words.after[lang]}</summary>
            {chapters}
          </details>
        </>
      ) : (
        chapters
      )}
    </section>
  )
}

import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Copy, Maximize2, X } from 'lucide-react'
import type { Kind, Service } from '../../calculator'
import { languages, translate, type Locale } from '../../i18n'
import areas from '../../postal-data/areas.json'
import { region } from '../AreaPicker'
import { phrases, ui, type Phrase } from './messages'
import style from './style.module.css'

// No sender/recipient fields, weight string or URL enter the counter card.
// Only the selected postal area, mail type and a current calculator service.
type Props = {
  from: string
  to: string
  kind: Kind
  setKind: (kind: Kind) => void
  lang: Locale
  service?: Service
  suspended: boolean
}

function topicList({ kind, service, suspended }: Props): Phrase[] {
  if (suspended) return ['restart']
  const topics: Phrase[] = ['quote', 'address']
  if (kind === 'printed') topics.push('inspect')
  topics.push('stamps', 'extra', 'pay', 'total')
  const counterOnly =
    service === 'registered' ||
    service === 'simple' ||
    service === 'recorded' ||
    service?.endsWith('Reg')
  if (!counterOnly && kind !== 'printed') topics.push('post')
  topics.push('receipt')
  return topics
}

function description({ from, to, kind, service }: Props, lang: Locale) {
  const t = translate(lang)
  const route = from === to ? ui.domestic[lang] : region(from, lang) + ' → ' + region(to, lang)
  // Use the mail type once. "plain" is also used for ordinary postcards.
  if (service === 'air' || service === 'sea')
    return [route, t(kind === 'card' ? (service === 'air' ? 'airCard' : 'seaCard') : service)].join(
      ' · ',
    )
  if (service === 'registered' && from !== to) return [route, t(kind), t('registered')].join(' · ')
  if (service && service !== 'plain' && from === 'CN') return [route, t(service)].join(' · ')
  const product =
    service === 'registered' && lang === 'ja'
      ? '一般書留'
      : service && service !== 'plain'
        ? t(service)
        : ''
  return [route, t(kind), product].filter(Boolean).join(' · ')
}

export default function CounterCard(props: Props) {
  const { from, to } = props
  const local = from === 'CN' ? 'zh-CN' : from === 'JP' ? 'ja' : null
  if (!local || !Object.hasOwn(areas, to)) return null
  return <Card key={from + to} {...props} local={local} />
}

function Card(props: Props & { local: Locale }) {
  const { lang, local, kind, setKind, from, to, suspended } = props
  const t = translate(lang)
  const topics = topicList(props)
  const [topic, select] = useState<Phrase>('quote')
  const index = Math.max(0, topics.indexOf(topic))
  const phrase = phrases[topics[index]]
  const route = description(props, local)
  const original = phrase.text[local]
  const count = topics.length

  function move(by: number) {
    select(topics[(index + count + by) % count])
  }

  return (
    <section className={style.card} aria-label={ui.title[lang]}>
      <div className={style.head}>
        <h3>
          {ui.title[lang]} · <span lang={local}>{languages[local]}</span>
        </h3>
        <div className={style.choices}>
          <select
            aria-label={t('type')}
            value={kind}
            onChange={(e) => {
              select('quote')
              setKind(e.target.value as Kind)
            }}
          >
            <option value="letter">{t('letter')}</option>
            <option value="card">{t('card')}</option>
            {((from === 'CN' && to === 'CN') || kind === 'printed') && (
              <option value="printed">{t('printed')}</option>
            )}
          </select>
          {suspended ? (
            <strong>{t('suspended')}</strong>
          ) : (
            <select
              aria-label={ui.topic[lang]}
              value={topics[index]}
              onChange={(e) => select(topics[e.target.selectedIndex])}
            >
              {topics.map((id) => (
                <option key={id} value={id}>
                  {phrases[id].label[lang]}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
      <PhraseDisplay
        lang={lang}
        local={local}
        language={languages[local]}
        route={route}
        original={original}
        translation={lang !== local ? phrase.text[lang] : undefined}
        translationLang={lang}
        count={count}
        index={index}
        move={move}
      />
    </section>
  )
}

export function PhraseDisplay({
  lang,
  local,
  language,
  route,
  original,
  translation,
  translationLang,
  count,
  index,
  move,
}: {
  lang: Locale
  local: string
  language: string
  route: string
  original: string
  translation?: string
  translationLang: string
  count: number
  index: number
  move: (by: number) => void
}) {
  const t = translate(lang)
  const dialog = useRef<HTMLDialogElement>(null)
  const display = useRef<HTMLButtonElement>(null)
  return (
    <>
      <div aria-live="polite" aria-atomic="true" className={style.readout}>
        <div lang={local} dir="auto">
          {route && (
            <div className={style.route} dir="auto">
              {route}
            </div>
          )}
          <p dir="auto">{original}</p>
        </div>
        {translation && (
          <div lang={translationLang} dir="auto" className={style.translation}>
            {translation}
          </div>
        )}
      </div>
      <div className={style.actions}>
        <button
          type="button"
          className="apply"
          ref={display}
          aria-haspopup="dialog"
          onClick={() => {
            dialog.current?.showModal()
            dialog.current?.querySelector('button')?.focus()
          }}
        >
          <Maximize2 size={16} />
          {ui.show[lang]}
        </button>
        <CopyPhrase
          key={route + original}
          lang={lang}
          text={route ? route + '\n' + original : original}
        />
      </div>
      <dialog
        className={style.dialog}
        ref={dialog}
        aria-label={ui.title[lang]}
        onClose={() => display.current?.focus({ preventScroll: true })}
        onKeyDown={(e) => {
          if (e.altKey || e.ctrlKey || e.metaKey) return
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault()
            move(e.key === 'ArrowRight' ? 1 : -1)
          }
        }}
      >
        <div className={style.head}>
          <span>{language}</span>
          <button type="button" onClick={() => dialog.current?.close()}>
            <X size={20} />
            {t('close')}
          </button>
        </div>
        <div className={style.readout} aria-live="polite" aria-atomic="true" lang={local} dir="auto">
          {route && (
            <div className={style.route} dir="auto">
              {route}
            </div>
          )}
          <p dir="auto">{original}</p>
        </div>
        {count > 1 && (
          <div className={style.pager}>
            <button type="button" aria-label={ui.prev[lang]} onClick={() => move(-1)}>
              <ArrowLeft />
            </button>
            <span>
              {index + 1} / {count}
            </span>
            <button type="button" aria-label={ui.next[lang]} onClick={() => move(1)}>
              <ArrowRight />
            </button>
          </div>
        )}
      </dialog>
    </>
  )
}

function CopyPhrase({ lang, text }: { lang: Locale; text: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle')
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setState('copied')
    } catch {
      setState('manual')
    }
  }
  return (
    <>
      <button type="button" className={style.copy} onClick={copy}>
        <Copy size={16} />
        <span aria-live="polite">
          {state === 'copied' ? translate(lang)('copiedAddress') : ui.copy[lang]}
        </span>
      </button>
      {state === 'manual' && (
        <label className={style.manual}>
          {ui.manual[lang]}
          <textarea
            dir="auto"
            rows={3}
            readOnly
            value={text}
            autoFocus
            onFocus={(e) => e.target.select()}
          />
        </label>
      )}
    </>
  )
}

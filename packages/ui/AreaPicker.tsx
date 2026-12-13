import { useRef, useState, useMemo } from 'react'
import { ChevronDown, Check, Search, X } from 'lucide-react'
import areas from '../postal-data/areas.json'
import { type Locale, translate } from '../i18n'
import { origin } from '../calculator'
const codes = Object.keys(areas)
const dictionaries = new Map<string, Intl.DisplayNames>()
export function region(code: string, lang: string) {
  if (!dictionaries.has(lang)) dictionaries.set(lang, new Intl.DisplayNames(lang, { type: 'region' }))
  return dictionaries.get(lang)!.of(code) || code
}
export const flag = (code: string) =>
  String.fromCodePoint(...[...code].map((c) => c.charCodeAt(0) + 127397))
const alias: Record<string, string> = {
  JP: 'riben 日本 nippon',
  DE: 'deguo deutschland',
  GB: 'uk england yingguo',
  US: 'usa meiguo',
  HK: 'xianggang',
  CN: 'zhongguo prc',
  SG: 'xinjiapo',
  TW: 'taiwan',
  FR: 'faguo',
  CA: 'jianada',
  AU: 'aozhou aodaliya',
  KR: 'hanguo',
}
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
export function AreaPicker({
  lang,
  code,
  set,
  label,
}: {
  lang: Locale
  code: string
  set: (value: string) => void
  label: string
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [search, query] = useState('')
  const [opened, open] = useState(false)
  const t = translate(lang)
  const options = useMemo(
    () =>
      opened
        ? codes
            .map((key) => ({
              key,
              name: region(key, lang),
              tokens: normalize(
                [
                  key,
                  alias[key],
                  ...['en', 'zh-CN', 'zh-TW', 'de', 'ja'].map((l) => region(key, l)),
                ].join(' '),
              ),
            }))
            .sort(
              (a, b) =>
                Number(origin(b.key)) - Number(origin(a.key)) || a.name.localeCompare(b.name, lang),
            )
        : [],
    [lang, opened],
  )
  const term = normalize(search)
  const rank = (item: (typeof options)[number]) =>
    item.key.toLowerCase() === term ? 0 : normalize(item.name).startsWith(term) ? 1 : 2
  const hits = term
    ? options.filter((item) => item.tokens.includes(term)).sort((a, b) => rank(a) - rank(b))
    : options
  function choose(value: string) {
    set(value)
    dialog.current?.close()
  }
  return (
    <>
      <button
        type="button"
        className="country field"
        aria-label={label + ' ' + region(code, lang)}
        onClick={() => {
          query('')
          open(true)
          dialog.current?.showModal()
          dialog.current?.querySelector('input')?.focus()
        }}
      >
        <span className="caption">{label}</span>
        <span className="selected">
          <span aria-hidden="true">{flag(code)}</span>
          <b>{region(code, lang)}</b>
          <ChevronDown size={16} />
        </span>
      </button>
      <dialog
        ref={dialog}
        aria-label={label}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close()
        }}
      >
        <div className="dialogBody">
          <div className="line">
            <h2>{label}</h2>
            <button className="icon" aria-label={t('close')} onClick={() => dialog.current?.close()}>
              <X />
            </button>
          </div>
          <label className="finder">
            <Search size={19} />
            <input
              autoFocus
              placeholder={t('search')}
              value={search}
              onChange={(e) => query(e.target.value)}
              onKeyDown={(e) => {
                if (!e.nativeEvent.isComposing && e.key === 'Enter' && hits.length) {
                  // Closing the dialog restores focus to its opener. Suppress the
                  // same Enter key's default activation or it reopens the picker.
                  e.preventDefault()
                  choose(hits[0].key)
                }
                if (e.key === 'ArrowDown') {
                  e.preventDefault()
                  dialog.current?.querySelector<HTMLButtonElement>('li button')?.focus()
                }
              }}
            />
          </label>
          <ul
            className="list"
            onKeyDown={(e) => {
              if (!(e.target instanceof HTMLButtonElement)) return
              const li = e.target.closest('li')
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault()
                const next = e.key === 'ArrowDown' ? li?.nextElementSibling : li?.previousElementSibling
                next?.querySelector('button')?.focus()
              }
            }}
          >
            {hits.map((item) => (
              <li key={item.key}>
                <button onClick={() => choose(item.key)}>
                  <span aria-hidden="true">{flag(item.key)}</span>
                  {item.name}
                  <small>{item.key}</small>
                  {item.key === code && <Check size={16} />}
                  {origin(item.key) && <small className="available">{t('select')}</small>}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  )
}

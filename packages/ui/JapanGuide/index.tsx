import { ArrowUpRight, ChevronRight } from 'lucide-react'
import { quote } from '../../calculator'
import { type Locale, translate } from '../../i18n'
import { region } from '../AreaPicker'
import { actions, references, verified } from './sources'
import { words } from './copy'
import './style.css'

const signs =
  /(郵便窓口|ゆうゆう窓口|簡易郵便局|切手|国際郵便|薄いもの|取集予定時刻|Letter-post → Air|From|To\b|AIR MAIL)/
function marked(text: string) {
  return text.split(signs).map((part, i) =>
    i % 2 ? (
      <bdi key={i} dir="ltr" lang={/^[A-Z]/.test(part) ? 'en' : 'ja'}>
        {part}
      </bdi>
    ) : (
      part
    ),
  )
}

type Props = { lang: Locale; to: string; expanded: boolean; onRates: () => void }
export default function JapanGuide({ lang, to, expanded, onRates }: Props) {
  if (to === 'JP') return null
  const w = words(lang),
    t = translate(lang)
  const card = quote('JP', to, 'card', 0)
  const air =
    card.timing?.kind === 'current' &&
    card.rows.some((row) => row.service === 'air' && row.method === 'box' && row.proof === 'none')
  function link(id: keyof typeof actions | keyof typeof references) {
    const source = { ...actions, ...references }[id]
    return (
      <a key={id} href={source.url} target="_blank" rel="noreferrer">
        {w(id)}
        <ArrowUpRight size={15} aria-hidden />
      </a>
    )
  }
  return (
    <details open={expanded} className="jp-postcard">
      <summary>
        {w('title')} · {region(to, lang)}
      </summary>
      <h3>{w('check')}</h3>
      <p>{marked(w('table'))}</p>
      {link('availability')}
      {air ? (
        <>
          <button type="button" className="aslink" onClick={onRates}>
            {w('rates')}
            <ChevronRight size={16} aria-hidden />
          </button>
          <details className="jp-after-check">
            <summary>{w('confirmed')}</summary>
            <ol>
              <li>
                <h3>{w('write')}</h3>
                <p>{w('stock')}</p>
                <div className="jp-sketch" dir="ltr" aria-hidden="true">
                  <div>
                    <span lang="en">From</span>
                    <i />
                    <strong lang="en">AIR MAIL</strong>
                    <i />
                    <i />
                  </div>
                  <div>
                    <span className="jp-stamp">{w('stamp')}</span>
                    <span lang="en">To</span>
                    <i />
                    <i />
                    <i />
                  </div>
                </div>
                <p>{marked(w('address'))}</p>
                <p>{marked(w('mark'))}</p>
              </li>
              <li>
                <h3>{w('buy')}</h3>
                <p>{marked(w('desk'))}</p>
                {link('find')}
                <p>{marked(w('stamps'))}</p>
                <p>{w('language')}</p>
                <div className="jp-phrase">
                  <strong lang="ja" dir="ltr">
                    このはがきを航空便で送るには、あといくら分の切手が必要ですか。
                  </strong>
                  {lang !== 'ja' && <span>{w('phrase')}</span>}
                </div>
                <p>{marked(w('payment'))}</p>
              </li>
              <li>
                <h3>{w('post')}</h3>
                <p>{marked(w('slot'))}</p>
                <p>{marked(w('last'))}</p>
              </li>
            </ol>
          </details>
        </>
      ) : (
        <>
          <p>
            {w(
              card.error === 'suspended' || card.rows.some((r) => r.service === 'sea')
                ? 'stopped'
                : 'unknown',
            )}
          </p>
          <p>{marked(w('desk'))}</p>
          {link('find')}
        </>
      )}
      {link('goods')}
      <details>
        <summary>{w('sourceTitle')}</summary>
        <small>
          {t('checked')} ·{' '}
          <time dateTime={verified.checked}>
            {new Date(verified.checked).toLocaleDateString(lang, { timeZone: 'UTC' })}
          </time>
        </small>
        {(Object.keys(references) as (keyof typeof references)[]).map(link)}
      </details>
    </details>
  )
}

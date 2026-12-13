import { ArrowUpRight, ChevronRight } from 'lucide-react'
import type { Kind } from '../../calculator'
import { type Locale, translate } from '../../i18n'
import { region } from '../AreaPicker'
import { copy } from './copy'
import { actions, references, verified } from './sources'
import './style.css'

type Props = { lang: Locale; to: string; kind: Kind; suspended: boolean; onRates: () => void }
const sources = { ...actions, ...references }

export default function ChinaGuide({ lang, to, kind, suspended, onRates }: Props) {
  const t = translate(lang)
  const w = (key: keyof typeof copy) => copy[key][lang]
  const local = to === 'CN',
    printed = kind === 'printed',
    card = kind === 'card'
  const international = !local && !['TW', 'HK', 'MO'].includes(to)
  const stop = suspended || (!local && printed)
  function link(id: keyof typeof sources) {
    return (
      <a key={id} href={sources[id].url} target="_blank" rel="noreferrer">
        {w(id)}
        <ArrowUpRight size={15} aria-hidden />
      </a>
    )
  }
  return (
    <details className="cn-mail" key={to + kind + String(suspended)} open>
      <summary>
        {w('title')} · {t(kind)} → {region(to, lang)}
      </summary>
      {stop ? (
        <>
          <p>{w(suspended ? 'halted' : 'outside')}</p>
          {link('find')}
        </>
      ) : (
        <ol>
          <li>
            <h3>{w('check')}</h3>
            {!local && <p>{w('call')}</p>}
            <p>{w('ask')}</p>
            {link('find')}
            <p>{w('language')}</p>
            <button type="button" className="aslink" onClick={onRates}>
              {w('rates')}
              <ChevronRight size={16} aria-hidden />
            </button>
          </li>
          <li>
            <h3>{w('prepare')}</h3>
            <p>{w(printed ? 'printed' : international ? kind : 'other')}</p>
            {international && (
              <>
                <div className={'cn-sketch' + (card ? ' cn-postcard' : '')} dir="ltr" aria-hidden="true">
                  <div>
                    <span>{card ? w('message') : t('sender')}</span>
                    <i />
                    <i />
                  </div>
                  <div>
                    <span className="cn-stamp">{t('stamp')}</span>
                    <span>{w('recipient')}</span>
                    <i />
                    <i />
                  </div>
                </div>
                <p>{w('address')}</p>
                <p>{w('sender')}</p>
              </>
            )}
            {!local && <p>{w('goods')}</p>}
          </li>
          <li>
            <h3>{w('buy')}</h3>
            <p>{w('stamps')}</p>
            {link('shop')}
            <p>{w('payment')}</p>
            {printed ? (
              <p>{w('desk')}</p>
            ) : (
              <>
                <p>{w(local ? 'box' : 'first')}</p>
                <p>{w('register')}</p>
              </>
            )}
          </li>
        </ol>
      )}
      <details>
        <summary>{w('sourceTitle')}</summary>
        <small>
          {t('checked')} ·{' '}
          <time dateTime={verified.checked}>
            {new Date(verified.checked).toLocaleDateString(lang, { timeZone: 'UTC' })}
          </time>
        </small>
        {(Object.keys(references) as (keyof typeof references)[])
          .filter((id) => (international && !stop) || (id !== 'format' && id !== 'rules'))
          .map(link)}
      </details>
    </details>
  )
}

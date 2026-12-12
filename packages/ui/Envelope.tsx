import { useState } from 'react'
import { Copy, Printer, RotateCcw } from 'lucide-react'
import { fields, formatAddress, layout, postalPatterns, type Values } from '../address'
import { translate, type Locale } from '../i18n'
import { region } from './AreaPicker'
export default function Envelope({ from, to, lang }: { from: string; to: string; lang: Locale }) {
  const t = translate(lang)
  const [values, update] = useState<Values>({})
  const [sender, setSender] = useState(''),
    [latin, setLatin] = useState(false),
    [copied, setCopied] = useState(false)
  const { order, hasLatin } = layout(to, latin)
  const text = formatAddress(to, values, to !== from, latin)
  const empty = !order.some((k) => values[k]?.trim())
  const preview = empty
    ? formatAddress(
        to,
        Object.fromEntries(order.filter((k) => k !== 'O').map((k) => [k, t(fields[k])])),
        from !== to,
        latin,
      )
    : text
  const invalid = !!values.Z && !!postalPatterns[to] && !postalPatterns[to].test(values.Z.trim())
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      window.prompt(t('copyText'), text)
    }
  }
  return (
    <section className="address-tool">
      <div className="line">
        <h2>
          {t('address')} · {region(to, lang)}
        </h2>
        {hasLatin && (
          <button className="aslink" onClick={() => setLatin(!latin)}>
            {latin ? t('native') : t('latin')}
          </button>
        )}
      </div>
      <div className="address-layout">
        <div className="address-fields">
          {order.map((k) => (
            <label key={k} className={k === 'A' ? 'wide' : ''}>
              <span>{t(fields[k])}</span>
              {k === 'A' ? (
                <textarea
                  rows={2}
                  value={values.A || ''}
                  onChange={(e) => update({ ...values, A: e.target.value })}
                />
              ) : (
                <input
                  value={values[k] || ''}
                  onChange={(e) => update({ ...values, [k]: e.target.value })}
                  aria-invalid={k === 'Z' && invalid}
                />
              )}
              {k === 'Z' && invalid && <span role="status">{t('invalidCode')}</span>}
            </label>
          ))}
          <label className="wide">
            <span>{t('sender')}</span>
            <textarea rows={2} value={sender} onChange={(e) => setSender(e.target.value)} />
          </label>
        </div>
        <div className="envelope-side">
          <div className="envelope">
            <div className="return" dir="auto">
              {sender || t('sender')}
            </div>
            <div className="stamp">{t('stamp')}</div>
            <div dir="auto" className={'recipient' + (empty ? ' draft' : '')} key={to + String(latin)}>
              {preview}
            </div>
          </div>
          <div className="letter-actions">
            <button
              onClick={() => {
                setSender('')
                update({})
              }}
            >
              <RotateCcw size={16} />
              {t('clear')}
            </button>
            <button disabled={empty || invalid} onClick={copy}>
              <Copy size={16} />
              {t(copied ? 'copiedAddress' : 'copyText')}
            </button>
            <button disabled={empty || invalid} onClick={() => window.print()}>
              <Printer size={16} />
              {t('print')}
            </button>
          </div>
          <div className="print-area">
            <div>{sender}</div>
            <div dir="auto">{text}</div>
          </div>
        </div>
      </div>
    </section>
  )
}

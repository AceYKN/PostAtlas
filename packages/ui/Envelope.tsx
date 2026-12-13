import { useState } from 'react'
import { Copy, Printer, RotateCcw } from 'lucide-react'
import type { Kind } from '../calculator'
import { fields, formatAddress, layout, postalPatterns, type Values } from '../address'
import { translate, type Locale } from '../i18n'
import { region } from './AreaPicker'
type Props = { from: string; to: string; lang: Locale; kind: Kind }
export default function Envelope({ from, to, lang, kind }: Props) {
  // SingPost Delivery Rates and Mailing Guidelines (2026), p. 6: envelopes only.
  const sg = from === 'SG' && kind === 'letter'
  const [reverse, flip] = useState(false)
  const back = sg && reverse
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
  const sideText = back ? sender : text
  const cannotPrint = back ? !sender.trim() : empty || invalid
  function turn(side: boolean) {
    flip(side)
    setCopied(false)
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(sideText)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      window.prompt(t('copyText'), sideText)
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
          {sg && (
            <>
              <div className="sg-turn" role="group" aria-label={t('sgEnvelope')}>
                <button type="button" aria-pressed={!back} onClick={() => turn(false)}>
                  {t('sgFront')}
                </button>
                <button type="button" aria-pressed={back} onClick={() => turn(true)}>
                  {t('sgBack')}
                </button>
              </div>
              <p className="sg-caption">{t('sgSender')}</p>
            </>
          )}
          <div className={sg ? 'envelope sg-face' : 'envelope'}>
            {(!sg || back) && (
              <div className="return" dir="auto">
                {sender || t('sender')}
              </div>
            )}
            {!back && (
              <>
                <div className="stamp">{t('stamp')}</div>
                <div
                  dir="auto"
                  className={'recipient' + (empty ? ' draft' : '')}
                  key={to + String(latin)}
                >
                  {preview}
                </div>
              </>
            )}
            {sg && <small>{t('sgZone')}</small>}
          </div>
          <div className="letter-actions">
            <button
              onClick={() => {
                setSender('')
                turn(false)
                update({})
              }}
            >
              <RotateCcw size={16} />
              {t('clear')}
            </button>
            <button disabled={cannotPrint} onClick={copy}>
              <Copy size={16} />
              {t(copied ? 'copiedAddress' : 'copyText')}
            </button>
            <button disabled={cannotPrint} onClick={() => window.print()}>
              <Printer size={16} />
              {sg ? t(back ? 'sgPrintBack' : 'sgPrintFront') : t('print')}
            </button>
          </div>
          {sg ? (
            <div className="print-area">
              <div className={back ? 'sg-print-back' : 'sg-print-front'} dir="auto">
                {sideText}
              </div>
            </div>
          ) : (
            <div className="print-area">
              <div>{sender}</div>
              <div dir="auto">{text}</div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

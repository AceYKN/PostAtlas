import layouts from '../postal-data/address.json'

type Layout = { fmt?: string; lfmt?: string; upper?: string; require?: string }
export const fields = {
  N: 'receiver',
  O: 'organization',
  A: 'street',
  D: 'district',
  C: 'city',
  S: 'province',
  Z: 'postcode',
} as const
export type Field = keyof typeof fields
export type Values = Partial<Record<Field, string>>
export const postalPatterns: Record<string, RegExp> = {
  US: /^\d{5}(-\d{4})?$/,
  JP: /^\d{3}-?\d{4}$/,
  TW: /^\d{3}(\d{2,3})?$/,
  CA: /^[ABCEGHJKLMNPRSTVXY]\d[ABCEGHJKLMNPRSTVWXYZ] ?\d[ABCEGHJKLMNPRSTVWXYZ]\d$/i,
  GB: /^(GIR ?0AA|[A-Z]{1,2}\d[\dA-Z]? ?\d[A-Z]{2})$/i,
  PL: /^\d\d-\d{3}$/,
  PT: /^\d{4}-\d{3}$/,
  NL: /^\d{4} ?[a-z]{2}$/i,
  SE: /^\d{3} ?\d\d$/,
  CZ: /^\d{3} ?\d\d$/,
  SK: /^\d{3} ?\d\d$/,
  ...Object.fromEntries(['FR', 'ES', 'DE', 'FI', 'IT', 'KR', 'EE'].map((k) => [k, /^\d{5}$/])),
  ...Object.fromEntries(
    ['AU', 'NZ', 'AT', 'BE', 'NO', 'CH', 'DK', 'LU', 'SI'].map((k) => [k, /^\d{4}$/]),
  ),
  CN: /^\d{6}$/,
  SG: /^\d{6}$/,
  IN: /^\d{6}$/,
}
export function layout(code: string, latin = false) {
  const l: Layout = layouts[code as keyof typeof layouts] || {}
  const pattern = ((latin && l.lfmt) || l.fmt || '%N%n%O%n%A%n%C').replace(/%[XLFT]/g, '')
  const order = Array.from(
    new Set(Array.from(pattern.matchAll(/%([NOADCSZ])/g), (match) => match[1] as Field)),
  )
  return { order, pattern, upper: l.upper || '', hasLatin: !!l.lfmt && l.lfmt !== l.fmt }
}
export function formatAddress(code: string, values: Values, international: boolean, latin = false) {
  const { pattern, upper } = layout(code, latin)
  const lines = pattern
    .split('%n')
    .map((raw) => {
      let s = raw.trim()
      if (!values.Z?.trim() || !international)
        s = s.replace(/^(?:[A-Z]{1,2}[ -]?|〒)(?=%Z)/, (prefix) =>
          values.Z?.trim() && prefix === '〒' ? prefix : '',
        )
      // The Turkish locality separator belongs to the template. A slash in
      // the actual street or apartment number must survive formatting.
      if (!values.C?.trim() || !values.S?.trim()) s = s.replace('%C/%S', '%C%S')
      if (!values.C?.trim()) s = s.replace(/%C[, -]+/, '')
      if (!values.S?.trim()) s = s.replace(/[, -]+%S/, ' ')
      return s
        .replace(/%([NOADCSZ])/g, (_, f: Field) => {
          const text = values[f]?.trim() || ''
          return upper.includes(f) || f === 'Z' ? text.toUpperCase() : text
        })
        .replace(/[ \t]+/g, ' ')
        .replace(/^[, -]+|[, -]+$/g, '')
        .trim()
    })
    .filter(Boolean)
  const country = new Intl.DisplayNames('en', { type: 'region' }).of(code)?.toUpperCase() || code
  if (international && !lines.includes(country) && code !== 'SG') lines.push(country)
  return lines.join('\n')
}

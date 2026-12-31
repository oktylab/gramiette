////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function shortNumber(value: string | number | null | undefined): string | null {
  const number = Number(value)
  if (value === null || value === undefined || value === '' || !Number.isFinite(number) || number < 0) return null
  const [digits = '', power] = number.toExponential(6).split('e')
  const exponent = Number(power)
  if (exponent >= -4 && exponent < 7) return String(Number(number.toPrecision(7)))
  return `${Number(digits)}e${exponent < 0 ? '-' : '+'}${String(Math.abs(exponent)).padStart(2, '0')}`
}

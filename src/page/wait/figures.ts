// About as wide as the text and as it wraps, and nothing of what it says.
export function figures(text: string): string {
  return text
    .replaceAll(/&#?\w+;/g, '.')
    .replaceAll(/\p{L}/gu, 'n')
    .replaceAll(/\p{N}/gu, '0')
    .replaceAll(/[^\sn0]/gu, '.')
}

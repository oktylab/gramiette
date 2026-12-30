// All that makes the same content another size.
export function circumstances(): string {
  const { documentElement } = document
  return [documentElement.lang, window.innerWidth, getComputedStyle(documentElement).fontSize].join(' ')
}

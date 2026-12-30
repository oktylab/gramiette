export function lineDirection(): 1 | -1 {
  return document.documentElement.dir === 'rtl' ? -1 : 1
}

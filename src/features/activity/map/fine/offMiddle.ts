// px from the middle of `strip` to the middle of what is in it.
export function offMiddle(strip: Element, one: Element): number {
  const [a, b] = [strip.getBoundingClientRect(), one.getBoundingClientRect()]
  return b.left + b.width / 2 - (a.left + a.width / 2)
}

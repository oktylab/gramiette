// Selects the old amount, so the first digit replaces it and a tap away loses nothing. Not inside the focus event itself,
// where Safari on iPhone drops it, and not once something was typed: the next digit would replace that one.
export function selectUntouched(field: HTMLInputElement): void {
  const before = field.value
  window.setTimeout(() => {
    if (document.activeElement === field && field.value === before) field.select()
  }, 0)
}

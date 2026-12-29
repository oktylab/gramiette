// The field that is being typed in says what is wrong with it once it is left.
export function leaveField(): void {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
}

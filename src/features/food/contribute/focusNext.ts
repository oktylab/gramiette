// Enter goes from field to field like the Next key of the phone says, and closes the keyboard after the last one.
export function focusNext(form: HTMLElement, field: HTMLElement): void {
  const fields = [...form.querySelectorAll<HTMLInputElement>('input.field')].filter(
    (input) => !input.closest('[inert]'),
  )
  const next = fields[fields.findIndex((input) => input === field) + 1]
  if (next) next.focus()
  else field.blur()
}

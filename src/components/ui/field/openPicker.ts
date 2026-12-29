// Opens the phone's own calendar or clock. Where it has none to show, the field still takes typing.
export function openPicker(field: HTMLInputElement): void {
  try {
    field.showPicker()
  } catch {
    // the browser refuses, or is too old to know it
  }
}

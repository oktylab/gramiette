// The finger's next events come to `el`, wherever it goes.
export function capturePointer(el: Element, pointer: number): void {
  try {
    el.setPointerCapture(pointer)
  } catch {
    // the pointer is gone already; its last event still ends the gesture
  }
}

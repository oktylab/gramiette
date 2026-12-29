import { Keyboard, type Seen } from './Keyboard'
import { isTextField } from './textField'

// Android closes the keyboard and leaves the field its focus. Whatever stands there for typing would stay, so the field is
// left as well.
export function leaveWithKeyboard(): () => void {
  const view = window.visualViewport
  if (!view || !window.matchMedia('(pointer: coarse)').matches) return () => undefined
  // times the scale, or zooming in by hand would look like a keyboard
  const seen = (): Seen => ({ width: Math.round(view.width * view.scale), height: view.height * view.scale })
  const keyboard = new Keyboard()
  const check = (): void => {
    const field = document.activeElement
    if (keyboard.hasClosed(seen()) && isTextField(field)) field.blur()
  }
  check()
  view.addEventListener('resize', check)
  return () => view.removeEventListener('resize', check)
}

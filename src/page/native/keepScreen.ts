import { callNative, hasPlugin } from './native'

// The screen stays on while somebody looks at a route.
export function keepScreen(isOn: boolean): void {
  if (hasPlugin('Recorder')) void callNative('Recorder', 'keepScreen', { on: isOn }).catch(() => null)
}

import { vi } from 'vitest'
import type { Bridge } from '@/page/native/native'
import { stubLocalStorage } from './localStorage'

export interface PhoneCall {
  plugin: string
  method: string
  options: object
}

export interface StubbedPhone {
  calls: PhoneCall[]
  methods: () => string[]
  stored: Map<string, string>
  /** how the plugins answer from now on; at first each answers an empty object */
  answers: (answer: (call: PhoneCall) => unknown) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Stands in for the Android app around the page: the bridge to its plugins, and the storage of the web view.
export function stubPhone(...plugins: string[]): StubbedPhone {
  const calls: PhoneCall[] = []
  let answerTo: (call: PhoneCall) => unknown = () => ({})

  const bridge: Bridge = {
    isNativePlatform: () => true,
    PluginHeaders: plugins.map((name) => ({ name })),
    nativePromise: (plugin, method, options = {}) => {
      const call = { plugin, method, options }
      calls.push(call)
      return Promise.resolve().then(() => answerTo(call))
    },
  }
  vi.stubGlobal('window', { location: { origin: 'https://localhost', port: '' }, Capacitor: bridge })
  return {
    calls,
    methods: () => calls.map(({ method }) => method),
    stored: stubLocalStorage(),
    answers: (answer) => {
      answerTo = answer
    },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How a plugin refuses.
export function refuse(code: string): never {
  throw Object.assign(new Error(code), { code })
}

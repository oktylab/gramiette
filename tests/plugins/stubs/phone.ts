import { vi } from 'vitest'
import type { Bridge } from '@/page/native/bridge'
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
  answers: (answer: (call: PhoneCall) => unknown) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
export function refuse(code: string): never {
  throw Object.assign(new Error(code), { code })
}

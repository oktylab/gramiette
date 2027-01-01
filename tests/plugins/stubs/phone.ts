import { vi } from 'vitest'
import type { PhoneBridge } from '@/frontend/services/phone/phoneBridge'
import { stubLocalStorage } from './localStorage'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface PhoneCall {
  plugin: string
  method: string
  options: object
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface StubbedPhone {
  calls: PhoneCall[]
  methods: () => string[]
  stored: Map<string, string>
  answers: (answer: (call: PhoneCall) => unknown) => void
  feels: (value: unknown) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stubPhone(...plugins: string[]): StubbedPhone {
  const calls: PhoneCall[] = []
  let hear = (_value: unknown): void => undefined
  let answerTo: (call: PhoneCall) => unknown = () => ({})

  const bridge: PhoneBridge = {
    isNativePlatform: () => true,
    PluginHeaders: plugins.map((name) => ({ name })),
    nativeCallback: (plugin, method, options, answer) => {
      calls.push({ plugin, method, options })
      hear = answer
    },
    nativePromise: (plugin, method, options = {}) => {
      const call = { plugin, method, options }
      calls.push(call)
      return Promise.resolve().then(() => answerTo(call))
    },
  }
  const drawn: unknown = Reflect.get(globalThis, 'window')
  if (typeof drawn === 'object' && drawn) Reflect.set(drawn, 'Capacitor', bridge)
  else vi.stubGlobal('window', { location: { origin: 'https://localhost', port: '' }, Capacitor: bridge })
  return {
    calls,
    methods: () => calls.map(({ method }) => method),
    stored: stubLocalStorage(),
    answers: (answer) => {
      answerTo = answer
    },
    feels: (value) => hear(value),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function refuse(code: string): never {
  throw Object.assign(new Error(code), { code })
}

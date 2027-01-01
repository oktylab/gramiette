import type { ActivityClock } from '@/shared/schemas/activity/activities'
import type { RecorderAllowed, RecorderNoticed } from '@/frontend/services/recorder/recorderPlaces'
import { TODAY } from '../clock'
import { type PhoneCall, type StubbedPhone, stubPhone } from './phone'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface StubbedRecorder {
  phone: StubbedPhone
  allowed: RecorderAllowed
  steps: RecorderAllowed
  clock: ActivityClock | null
  isOff: boolean
  isWatched: boolean
  lines: string[]
  startedAt: string
  now: number
  notice: (noticed: RecorderNoticed) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stubRecorderPhone(): StubbedRecorder {
  const phone = stubPhone('Recorder')
  const early: RecorderNoticed[] = []
  let tell = (noticed: RecorderNoticed): void => void early.push(noticed)
  const recorder: StubbedRecorder = {
    phone,
    allowed: 'yes',
    steps: 'yes',
    clock: null,
    isOff: false,
    isWatched: false,
    lines: [],
    startedAt: '',
    now: Date.parse(`${TODAY}T11:00:00.000Z`),
    notice: (noticed) => tell(noticed),
  }
  const bridge: unknown = Reflect.get(window, 'Capacitor')
  if (typeof bridge === 'object' && bridge)
    Reflect.set(bridge, 'nativeCallback', (_plugin: string, _method: string, _options: object, answer: typeof tell) => {
      tell = answer
      recorder.isWatched = true
      early.splice(0).forEach(answer)
    })
  phone.answers((call) => answerOf(recorder, call))
  return recorder
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function answerOf(recorder: StubbedRecorder, { method, options }: PhoneCall): unknown {
  const { clock } = recorder
  const now = new Date(recorder.now)
  const asked = Reflect.get(options, 'of') === 'steps' ? 'steps' : 'allowed'
  const goes = { seconds: clock?.seconds ?? 0, goingSince: now.toISOString() }
  const answers: Record<string, () => unknown> = {
    allowed: () => ({ allowed: recorder[asked] }),
    ask: () => ({ allowed: (recorder[asked] = recorder[asked] === 'no' ? 'no' : 'yes') }),
    unwatch: () => void (recorder.isWatched = false),
    turnOn: () => ({ isOn: true }),
    start: () => {
      recorder.startedAt = new Date(Number(Reflect.get(options, 'startedAt'))).toISOString()
      recorder.clock = { ...goes, seconds: Number(Reflect.get(options, 'seconds')) }
    },
    resume: () => void (recorder.clock = goes),
    pause: () => void (recorder.clock = clock && stands(clock, now)),
    stop: () => void (recorder.clock = null),
    read: () => ({
      text: recorder.lines.slice(Number(Reflect.get(options, 'from'))).join('\n'),
      to: recorder.lines.length,
      isAll: true,
      clock: recorder.clock,
      isOff: recorder.isOff,
    }),
    finish: () => ({ path: fileOf(recorder.lines) }),
  }
  return answers[method]?.() ?? {}
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fileOf(lines: string[]): string {
  const path = '/recording.ndjson'
  const { fetch } = globalThis
  globalThis.fetch = async (input, init) => {
    if (input !== path) return fetch(input, init)
    globalThis.fetch = fetch
    return new Response(lines.join('\n'))
  }
  return path
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const stands = ({ seconds, goingSince }: ActivityClock, now: Date): ActivityClock => ({
  seconds: Math.round(seconds + (goingSince ? (now.getTime() - Date.parse(goingSince)) / 1000 : 0)),
  goingSince: null,
})

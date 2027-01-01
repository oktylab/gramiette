import type { ActivityClock } from '@/shared/schemas/activity/activities'
import { FASTEST_KMH, LIVE, TRACK } from '@/shared/config/activity/activity'
import { ROUGH, SMOOTH, STANDING } from '@/shared/config/activity/smooth'
import type { Bytes } from '@/shared/utils/packed'
import { callNative, listenNative, readFile } from '@/frontend/services/phone/phoneBridge'
import type {
  RecorderAllowed,
  RecorderAsked,
  RecorderNoticed,
  RecorderPlaces,
  RecorderRead,
  RecorderRun,
} from './recorderPlaces'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Answer {
  text: string
  to: number
  isAll: boolean
  clock?: ActivityClock
  isOff: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class RecorderPhonePlaces implements RecorderPlaces {
  readonly allowed = async (of: RecorderAsked): Promise<RecorderAllowed> =>
    (await this.call<{ allowed: RecorderAllowed }>('allowed', { of })).allowed

  readonly ask = async (of: RecorderAsked): Promise<boolean> =>
    (await this.call<{ allowed: RecorderAllowed }>('ask', { of })).allowed === 'yes'

  readonly watch = (onNoticed: (noticed: RecorderNoticed) => void): (() => void) => {
    listenNative('Recorder', 'watch', onNoticed)
    return () => void this.call('unwatch').catch(() => undefined)
  }

  readonly openSettings = async (): Promise<void> => {
    await this.call('openSettings')
  }

  readonly turnOn = async (): Promise<boolean> => (await this.call<{ isOn: boolean }>('turnOn')).isOn

  readonly start = async ({ notice, startedAt, id, seconds }: RecorderRun): Promise<void> => {
    const rules = {
      ...{ ...TRACK, ...SMOOTH, ...STANDING, ...ROUGH },
      fastestKmh: FASTEST_KMH.bike,
      shownAfter: LIVE.shownAfter,
    }
    await this.call('start', { ...rules, ...notice, id, seconds, startedAt: Date.parse(startedAt) })
  }

  readonly pause = async (): Promise<void> => {
    await this.call('pause')
  }

  readonly resume = async (): Promise<void> => {
    await this.call('resume')
  }

  readonly stop = async (): Promise<void> => {
    await this.call('stop')
  }

  readonly read = async (id: string, from: number): Promise<RecorderRead> => {
    const { text, clock, ...read } = await this.call<Answer>('read', { id, from })
    return { ...read, lines: text.split('\n').filter(Boolean), clock: clock ?? null }
  }

  readonly finish = async (id: string): Promise<ReadableStream<Bytes> | null> => {
    const { path } = await this.call<{ path?: string }>('finish', { id })
    return path === undefined ? null : readFile(path)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private call<Answered>(method: string, options?: object): Promise<Answered> {
    return callNative<Answered>('Recorder', method, options)
  }
}

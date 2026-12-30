import { FASTEST_KMH, TRACK } from '@/config/activity'
import { SMOOTH, STANDING } from '@/config/smooth'
import type { ActivityClock } from '@/domain/activity'
import { callNative, listenNative } from '@/page/native/native'
import type { Allowed, Noticed, Places, Read, Run } from './places'

const PLUGIN = 'Recorder'

interface Answer {
  text: string
  clock?: ActivityClock
  isOff: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// RecorderPlugin.java: it goes on with the screen off and without this page.
export class PhonePlaces implements Places {
  readonly allowed = async (): Promise<Allowed> => (await callNative<{ allowed: Allowed }>(PLUGIN, 'allowed')).allowed

  readonly ask = async (): Promise<boolean> => (await callNative<{ allowed: Allowed }>(PLUGIN, 'ask')).allowed === 'yes'

  readonly watch = (onNoticed: (noticed: Noticed) => void): (() => void) => {
    listenNative(PLUGIN, 'watch', onNoticed)
    return () => void callNative(PLUGIN, 'unwatch').catch(() => undefined)
  }

  readonly openSettings = async (): Promise<void> => {
    await callNative(PLUGIN, 'openSettings')
  }

  readonly turnOn = async (): Promise<boolean> => (await callNative<{ isOn: boolean }>(PLUGIN, 'turnOn')).isOn

  // With the numbers a way is read by, so that the notice counts as the page does. What it is, only the whole way tells.
  readonly start = async ({ notice, startedAt, id, seconds }: Run): Promise<void> => {
    const rules = { ...TRACK, ...SMOOTH, ...STANDING, fastestKmh: FASTEST_KMH.bike }
    await callNative(PLUGIN, 'start', { ...rules, ...notice, id, seconds, startedAt: Date.parse(startedAt) })
  }

  readonly pause = async (): Promise<void> => {
    await callNative(PLUGIN, 'pause')
  }

  readonly resume = async (): Promise<void> => {
    await callNative(PLUGIN, 'resume')
  }

  readonly stop = async (): Promise<void> => {
    await callNative(PLUGIN, 'stop')
  }

  readonly read = async (id: string, known: number): Promise<Read> => {
    const { text, clock, isOff } = await callNative<Answer>(PLUGIN, 'read', { id, known })
    return { lines: text.split('\n').filter(Boolean), clock: clock ?? null, isOff }
  }
}

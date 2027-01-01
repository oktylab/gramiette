import { ask } from '@/frontend/services/api/apiRequest'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { recorderKeep } from '@/frontend/services/recorder/recorderKeep'
import { sampleRecording } from './sampleRecording'
import { activities } from '@/shared/schemas/activity/activities'
import { addDays } from '@/shared/utils/days'
import { WALK, WALKS } from '../config/samples'
import { type Fixes, sampleFixes } from './sampleFixes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function fillActivities(): Promise<void> {
  const whole = sampleFixes()
  for (const { ago, share = 1, faster = 1, hour = WALK.startsAt } of WALKS) {
    const until = Math.round(whole.t.length * share)
    const fixes: Fixes = { ...partOf(whole, until), t: whole.t.slice(0, until).map((t) => t / faster) }
    await saveWalk({ date: addDays(clockCalendar.localISO(), -ago), hour, fixes })
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Walk {
  date: string
  hour: number
  fixes: Fixes
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function saveWalk({ date, hour, fixes }: Walk): Promise<void> {
  const start = new Date(`${date}T${String(hour).padStart(2, '0')}:10:00`)
  const at = new Date(start.getTime() + (fixes.t.at(-1) ?? 0) * 1000)
  const { item } = await ask(activities.start, { body: { date, at: start.toISOString() } })
  await recorderKeep(item.id, new Blob([sampleRecording(fixes, start).join('\n')]).stream())
  await ask(activities.finish, { params: { id: item.id }, body: { at: at.toISOString(), along: {} } })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const partOf = (fixes: Fixes, until: number): Fixes => ({
  t: fixes.t.slice(0, until),
  lat: fixes.lat.slice(0, until),
  lon: fixes.lon.slice(0, until),
  h: fixes.h.slice(0, until),
  acc: fixes.acc.slice(0, until),
  air: fixes.air.slice(0, until),
  after: [],
})

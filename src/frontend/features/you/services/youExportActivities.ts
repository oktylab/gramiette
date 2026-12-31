import { APP } from '@/shared/config/system/app'
import { activities } from '@/shared/schemas/activity/activities'
import { ask } from '@/frontend/services/api/apiRequest'
import { zip } from '@/frontend/features/you/utils/data/youZip'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { saveFile } from '@/frontend/services/phone/phoneShare'
import { youGpx } from '@/frontend/features/you/utils/data/youGpx'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function youExportActivities(): Promise<void> {
  const { items } = await ask(activities.times, {})
  const files: { name: string; text: string }[] = []
  for (const { id, startedAt } of items) {
    const { item } = await ask(activities.get, { params: { id } })
    const start = new Date(startedAt)
    const clock = `${start.getHours()}`.padStart(2, '0') + `${start.getMinutes()}`.padStart(2, '0')
    files.push({
      name: `${clockCalendar.localISO(start)}-${clock}-${id.slice(0, 4)}.gpx`,
      text: youGpx(item, APP.name),
    })
  }
  await saveFile(`${APP.id}-activities-${clockCalendar.localISO()}.zip`, await zip(files))
}

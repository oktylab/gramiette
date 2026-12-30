import { APP } from '@/config/app'
import { activities } from '@/contracts/activities'
import { ask } from '@/page/api/ask'
import { zip } from '@/page/files/zip'
import { localISO } from '@/page/format/days'
import { saveFile } from '@/page/native/files/saveFile'
import { gpxOf } from '@/rules/routes/gpxOf'

// Each route as a file of its own, together in one: most apps take one route from one file.
export async function exportActivities(): Promise<void> {
  const { items } = await ask(activities.times, {})
  const files: { name: string; text: string }[] = []
  for (const { id, startedAt } of items) {
    const { item } = await ask(activities.get, { params: { id } })
    const start = new Date(startedAt)
    const clock = `${start.getHours()}`.padStart(2, '0') + `${start.getMinutes()}`.padStart(2, '0')
    files.push({ name: `${localISO(start)}-${clock}-${id.slice(0, 4)}.gpx`, text: gpxOf(item, APP.name) })
  }
  await saveFile(`${APP.file}-activities-${localISO()}.zip`, await zip(files))
}

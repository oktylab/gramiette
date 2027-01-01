import { APP } from '@/shared/config/system/app'
import { pathTo } from '@/shared/core/endpoint'
import { activities } from '@/shared/schemas/activity/activities'
import { dataFiles } from '@/shared/schemas/profile/dataFiles'
import type { YouExportWanted } from '@/frontend/features/you/schemas/youExport'
import { youLogFile } from './youLogFile'
import { youGpx } from '@/frontend/features/you/utils/data/youGpx'
import { zip } from '@/frontend/features/you/utils/data/youZip'
import { ask } from '@/frontend/services/api/apiRequest'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { phoneSeen } from '@/frontend/services/phone/phoneSeen'
import { fileFromApi, keepFile, type PhoneDraft, type PhoneFile } from '@/frontend/services/phone/phoneShare'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface YouExportCall {
  wanted: YouExportWanted
  signal: AbortSignal
  onDone: (done: number) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function youExportFile(call: YouExportCall): Promise<PhoneFile | null> {
  const since = performance.now()
  const file = await fileOf(call)
  if (!file || call.signal.aborted) return null
  await phoneSeen(since)
  return file
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function fileOf(call: YouExportCall): Promise<PhoneFile | null> {
  if (call.wanted.is === 'logs') return youLogFile(call.wanted.span)
  const draft = await draftOf(call.wanted, call)
  return draft && !call.signal.aborted ? keepFile(draft) : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function draftOf(wanted: Exclude<YouExportWanted, { is: 'logs' }>, call: YouExportCall): Promise<PhoneDraft | null> {
  if (wanted.is === 'activities') return routesOf(wanted.picked, call)
  const query = wanted.is === 'table' ? { format: 'csv', kind: wanted.kind, ...wanted.days } : {}
  return fileFromApi(pathTo(dataFiles.export, { query }), `${APP.id}-export`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function routesOf(
  picked: { id: string; startedAt: string }[],
  { signal, onDone }: YouExportCall,
): Promise<PhoneDraft | null> {
  const files: { name: string; text: string }[] = []
  for (const { id, startedAt } of picked) {
    if (signal.aborted) return null
    const { item } = await ask(activities.get, { params: { id } })
    files.push({ name: `${momentOf(new Date(startedAt))}-${id.slice(0, 4)}.gpx`, text: youGpx(item, APP.name) })
    onDone(files.length)
  }
  const [only] = files
  if (only && files.length === 1)
    return { name: `${APP.id}-${only.name}`, content: new Blob([only.text], { type: 'application/gpx+xml' }) }
  return { name: `${APP.id}-activities-${clockCalendar.localISO()}.zip`, content: await zip(files) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function momentOf(start: Date): string {
  const clock = [start.getHours(), start.getMinutes()].map((part) => `${part}`.padStart(2, '0')).join('')
  return `${clockCalendar.localISO(start)}-${clock}`
}

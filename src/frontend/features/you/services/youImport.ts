import type { ImportApp } from '@/shared/enums/activity'
import { activities, type ActivityFileInput } from '@/shared/schemas/activity/activities'
import { ask } from '@/frontend/services/api/apiRequest'
import { MapAlong } from '@/frontend/services/map/along/MapAlong'
import { unzip } from '@/frontend/utils/export/exportZip'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { activityInFile } from '@/shared/calculations/activity/file/activityInFile'
import { kindAt } from '@/shared/calculations/activity/line/kind'
import { jsonRead } from '@/shared/utils/jsonRead'
import { type YouFileRoute, isSameTime, type YouSpan } from '@/frontend/features/you/utils/import/youFileRoute'
import { YouFtbActivity } from '@/frontend/features/you/schemas/youFtbActivity'
import { youFtbRoute } from '@/frontend/features/you/utils/import/youFtbRoute'
import { youGpxRoutes } from '@/frontend/features/you/utils/import/youGpxRoutes'
import type { YouFoundItem } from './youFoundItem'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Routes = () => Promise<YouFileRoute[]>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Found extends YouSpan, Omit<YouFoundItem, 'is' | 'add'> {
  isEmpty: boolean
  route: () => Promise<YouFileRoute | undefined>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function youImport(app: ImportApp, file: Blob): Promise<YouFoundItem[] | null> {
  const found: Found[] = []
  for (const routes of app === 'fitotrack' ? await inFtb(file) : await inGpx(file)) {
    for (const [i, route] of (await routes()).entries())
      found.push(foundOf(route, app, async () => (await routes())[i]))
    await new Promise((done) => setTimeout(done))
  }
  return found.length ? itemsOf(found, app) : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function itemsOf(found: Found[], app: ImportApp): Promise<YouFoundItem[]> {
  const { items } = await ask(activities.times, {})
  const ids = new Set(items.map(({ id }) => id))
  const taken: YouSpan[] = items.map((item) => ({
    start: Date.parse(item.startedAt),
    end: Date.parse(item.finishedAt),
  }))
  const map = new MapAlong()
  return found
    .toSorted((one, other) => other.start - one.start)
    .map(({ start, end, isEmpty, route, ...item }) => {
      const isHere = ids.has(item.id) || taken.some((span) => isSameTime(span, { start, end }))
      if (!isHere) taken.push({ start, end })
      const is = isEmpty ? 'empty' : 'new'
      return { ...item, is: isHere ? 'here' : is, add: async () => add(await route(), { id: item.id, app, map }) }
    })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function foundOf(route: YouFileRoute, app: ImportApp, again: Found['route']): Found {
  const input = inputOf(route, { id: route.id ?? crypto.randomUUID(), app })
  const activity = activityInFile(input)
  const { start, end, distanceM } = route
  if (activity) {
    const { id, startedAt, finishedAt, seconds, fromApp, data } = activity
    const { kind, distanceM: metres, outline } = data
    const looks = { kind, startedAt: startedAt.toISOString(), seconds, distanceM: metres, outline, fromApp }
    return { id, start: startedAt.getTime(), end: finishedAt.getTime(), isEmpty: false, looks, route: again }
  }
  const metres = distanceM ?? 0
  const kind = route.kind ?? kindAt(metres / 1000 / ((end - start) / 3_600_000))
  const seconds = Math.round((end - start) / 1000)
  const looks = { kind, startedAt: input.startedAt, seconds, distanceM: metres, outline: [], fromApp: app }
  return { id: input.id, start, end, isEmpty: true, looks, route: again }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function inputOf(
  { start, end, kind, fixes, own }: YouFileRoute,
  { id, app }: { id: string; app: ImportApp },
): ActivityFileInput {
  const [startedAt, finishedAt] = [new Date(start).toISOString(), new Date(end).toISOString()]
  return { id, date: clockCalendar.localISO(new Date(start)), startedAt, finishedAt, kind, fromApp: app, fixes, own }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function add(
  route: YouFileRoute | undefined,
  { id, app, map }: { id: string; app: ImportApp; map: MapAlong },
): ReturnType<YouFoundItem['add']> {
  if (!route) return null
  const body = { ...inputOf(route, { id, app }), fixes: await map.fill(id, route.fixes) }
  const { item } = await ask(activities.import, { body })
  return item ? () => ask(activities.remove, { params: { id: item.id } }) : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function inFtb(file: Blob): Promise<Routes[]> {
  const files = (await unzip(file))?.filter(({ name }) => /(^|\/)workout_[^/]*\.json$/.test(name)) ?? []
  return files.map(({ text }) => async () => {
    const activity = YouFtbActivity.safeParse(jsonRead(await text()))
    return activity.success ? [youFtbRoute(activity.data)] : []
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function inGpx(file: Blob): Promise<Routes[]> {
  const files = (await unzip(file))?.filter(({ name }) => name.toLowerCase().endsWith('.gpx')) ?? [file]
  return files.map((one) => async () => youGpxRoutes(await one.text()))
}

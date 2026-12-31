import type { ImportApp } from '@/shared/enums/activity'
import { activities } from '@/shared/schemas/activity/activities'
import { ask } from '@/frontend/services/api/apiRequest'
import { MapAlong } from '@/frontend/services/map/along/MapAlong'
import { unzip } from '@/frontend/features/you/utils/data/youZip'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { cameTo } from '@/shared/calculations/activity/way/arrival'
import { kindAt } from '@/shared/calculations/activity/line/kind'
import { type YouFileRoute, isSameTime, type YouSpan } from '@/frontend/features/you/utils/import/youFileRoute'
import { YouFtbActivity } from '@/frontend/features/you/schemas/youFtbActivity'
import { youFtbRoute } from '@/frontend/features/you/utils/import/youFtbRoute'
import { youGpxRoutes } from '@/frontend/features/you/utils/import/youGpxRoutes'
import type { YouFoundItem } from './youFoundItem'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function youImport(app: ImportApp, file: Blob): Promise<YouFoundItem[] | null> {
  const routes = app === 'fitotrack' ? await readFtb(file) : await readGpx(file)
  return routes && foundActivities(routes, app)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function foundActivities(routes: YouFileRoute[], fromApp: ImportApp): Promise<YouFoundItem[]> {
  const { items } = await ask(activities.times, {})
  const taken: YouSpan[] = items.map((item) => ({
    start: Date.parse(item.startedAt),
    end: Date.parse(item.finishedAt),
  }))
  const ids = new Set(items.map(({ id }) => id))
  const found: YouFoundItem[] = []
  const map = new MapAlong()
  for (const route of routes.toSorted((one, other) => other.start - one.start)) {
    const isHere = ids.has(route.id ?? '') || taken.some((span) => isSameTime(span, route))
    if (!isHere) taken.push(route)
    found.push(foundOf(route, fromApp, isHere, map))
    await new Promise((done) => setTimeout(done))
  }
  return found
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function foundOf(route: YouFileRoute, fromApp: ImportApp, isHere: boolean, map: MapAlong): YouFoundItem {
  const { start, end, distanceM } = route
  const id = route.id ?? crypto.randomUUID()
  const come = cameTo(route.fixes, [], { startedAt: new Date(start), finishedAt: new Date(end) })
  const metres = come?.distanceM ?? distanceM ?? 0
  const is = come ? 'new' : 'empty'
  const startedAt = new Date(start).toISOString()
  return {
    id,
    is: isHere ? 'here' : is,
    looks: {
      kind: route.kind ?? come?.kind ?? kindAt(metres / 1000 / ((end - start) / 3_600_000)),
      startedAt,
      seconds: come?.seconds ?? Math.round((end - start) / 1000),
      distanceM: metres,
      outline: come?.outline ?? [],
      fromApp,
    },
    add: async () => {
      const when = { date: clockCalendar.localISO(new Date(start)), startedAt, finishedAt: new Date(end).toISOString() }
      const fixes = await map.fill(id, route.fixes)
      const { item } = await ask(activities.import, { body: { id, ...when, kind: route.kind, fromApp, fixes } })
      return item ? () => ask(activities.remove, { params: { id } }) : null
    },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function readFtb(file: Blob): Promise<YouFileRoute[] | null> {
  const files = (await unzip(file))?.filter(({ name }) => /(^|\/)workout_[^/]*\.json$/.test(name))
  if (!files?.length) return null
  const routes: YouFileRoute[] = []
  for (const { text } of files) {
    const activity = YouFtbActivity.safeParse(JSON.parse(await text()))
    if (activity.success) routes.push(youFtbRoute(activity.data))
  }
  return routes.length ? routes : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function readGpx(file: Blob): Promise<YouFileRoute[] | null> {
  const files = (await unzip(file))?.filter(({ name }) => name.toLowerCase().endsWith('.gpx')) ?? [file]
  const routes: YouFileRoute[] = []
  for (const one of files) routes.push(...(youGpxRoutes(await one.text()) ?? []))
  return routes.length ? routes : null
}

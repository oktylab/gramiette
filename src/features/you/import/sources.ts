import type { ImportApp } from '@/config/importApps'
import { activities } from '@/contracts/activities'
import type { MessageKey } from '@/i18n'
import type { Resource } from '@/page/api/dependsOn'
import { ask } from '@/page/api/request'
import { MapAlong } from '@/page/atlas/along/MapAlong'
import { unzip } from '@/page/files/zip'
import { localISO } from '@/page/format/days'
import { cameTo } from '@/rules/activity/cameTo'
import { kindAt } from '@/rules/activity/line/kindOf'
import { type FileRoute, isSameTime, type Span } from '@/rules/routes/fileRoute'
import { FtbActivity, ftbRoute } from '@/rules/routes/ftbRoute'
import { gpxRoutes } from '@/rules/routes/gpxRoutes'
import type { FoundItem } from './foundItem'

const HOUR = 3_600_000

const ACTIVITY = /(^|\/)workout_[^/]*\.json$/

const ZIP = 'application/zip,application/x-zip-compressed,application/octet-stream'

export type Stage =
  | { is: 'apps' }
  | { is: 'reading'; source: Source; file: string }
  | { is: 'adding'; source: Source; count: number }
  | { is: 'found'; source: Source; items: FoundItem[]; picked: ReadonlySet<string> }

export interface Source {
  app: ImportApp
  brings: MessageKey
  types: string
  changed: Resource
  read: (file: Blob) => Promise<FoundItem[] | null>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function foundActivities(routes: FileRoute[], fromApp: ImportApp): Promise<FoundItem[]> {
  const { items } = await ask(activities.times, {})
  const taken: Span[] = items.map((item) => ({ start: Date.parse(item.startedAt), end: Date.parse(item.finishedAt) }))
  const ids = new Set(items.map(({ id }) => id))
  const found: FoundItem[] = []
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
function foundOf(route: FileRoute, fromApp: ImportApp, isHere: boolean, map: MapAlong): FoundItem {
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
      kind: route.kind ?? come?.kind ?? kindAt(metres / 1000 / ((end - start) / HOUR)),
      startedAt,
      seconds: come?.seconds ?? Math.round((end - start) / 1000),
      distanceM: metres,
      outline: come?.outline ?? [],
      fromApp,
    },
    add: async () => {
      const when = { date: localISO(new Date(start)), startedAt, finishedAt: new Date(end).toISOString() }
      const fixes = await map.fill(id, route.fixes)
      const { isAdded } = await ask(activities.takeIn, { body: { id, ...when, kind: route.kind, fromApp, fixes } })
      return isAdded ? () => ask(activities.remove, { params: { id } }) : null
    },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function readFtb(file: Blob): Promise<FileRoute[] | null> {
  const files = (await unzip(file))?.filter(({ name }) => ACTIVITY.test(name))
  if (!files?.length) return null
  const routes: FileRoute[] = []
  for (const { text } of files) {
    const activity = FtbActivity.safeParse(JSON.parse(await text()))
    if (activity.success) routes.push(ftbRoute(activity.data))
  }
  return routes.length ? routes : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function readGpx(file: Blob): Promise<FileRoute[] | null> {
  const files = (await unzip(file))?.filter(({ name }) => name.toLowerCase().endsWith('.gpx')) ?? [file]
  const routes: FileRoute[] = []
  for (const one of files) routes.push(...(gpxRoutes(await one.text()) ?? []))
  return routes.length ? routes : null
}

export const SOURCES: Source[] = [
  {
    app: 'fitotrack',
    brings: 'you.import.activities',
    types: `.ftb,${ZIP}`,
    changed: activities,
    read: async (file) => {
      const routes = await readFtb(file)
      return routes && foundActivities(routes, 'fitotrack')
    },
  },
  {
    app: 'gpx',
    brings: 'you.import.routes',
    types: `.gpx,.zip,application/gpx+xml,application/xml,text/xml,${ZIP}`,
    changed: activities,
    read: async (file) => {
      const routes = await readGpx(file)
      return routes && foundActivities(routes, 'gpx')
    },
  },
]

import type { ImportApp } from '@/config/importApps'
import { activities } from '@/contracts/activities'
import type { FoundItem } from '@/features/you/data/import/FoundItem'
import { ask } from '@/page/api/ask'
import { localISO } from '@/page/format/days'
import { MapAlong } from '@/page/map/MapAlong'
import { cameTo } from '@/rules/activity/cameTo'
import { kindAt } from '@/rules/activity/kindOf'
import type { FileRoute } from '@/rules/routes/FileRoute'
import { isSameTime, type Span } from '@/rules/routes/isSameTime'

const HOUR = 3_600_000

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The routes of a file as the app would keep them.
export async function foundActivities(routes: FileRoute[], fromApp: ImportApp): Promise<FoundItem[]> {
  const { items } = await ask(activities.times, {})
  const taken: Span[] = items.map((item) => ({ start: Date.parse(item.startedAt), end: Date.parse(item.finishedAt) }))
  const ids = new Set(items.map(({ id }) => id))
  const found: FoundItem[] = []
  const map = new MapAlong()
  for (const route of routes.toSorted((one, other) => other.start - one.start)) {
    // by its name too: its time here may have been put right
    const isHere = ids.has(route.id ?? '') || taken.some((span) => isSameTime(span, route))
    if (!isHere) taken.push(route)
    found.push(foundOf(route, fromApp, isHere, map))
    // each takes the phone a moment: what else is on the screen gets its turn in between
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

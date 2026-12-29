import type { GraphLine } from './graphLine'
import { alongMill } from './alongMill'
import { alongRoute } from './alongRoute'
import { poolLines, repsLines, roundsLines, timeLines } from './countLines'
import { gymLines } from './gymLines'
import type { Look } from './look'

// What can be looked at: along a route and a treadmill, and for the others from one time to the next.
export function linesOf(look: Look): GraphLine[] {
  const { item, profile } = look
  const { detail } = item
  switch (detail.way) {
    case 'route':
      return profile && profile.along.length > 1 ? alongRoute(look, profile) : timeLines(look)
    case 'mill':
      return alongMill(look, detail)
    case 'gym':
      return detail.exercises.some(({ sets }) => sets.length) ? gymLines(look, detail) : timeLines(look)
    case 'reps':
      return repsLines(look)
    case 'rounds':
      return detail.rounds.length ? roundsLines(look) : timeLines(look)
    case 'pool':
      return poolLines(look)
  }
}

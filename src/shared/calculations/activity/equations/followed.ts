import { square } from '@/shared/utils/numbers'
import { type EquationChange, Equations, type Found, type Says, type EquationStart } from './Equations'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface Lasting {
  off: number
  lasts: number
  isByMetres?: boolean
  drifts?: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface EquationSource<Name extends string, Moment extends object> {
  errors: (moment: Moment) => Partial<Record<Name, Lasting>>
  says: (moment: Moment, now: Found<Name>) => Says<Name>[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Gone {
  seconds: number
  metres: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Followed<Name extends string, Moment extends object> {
  starts: (moment: Moment) => Partial<Record<Name, EquationStart>>
  gone: (moment: Moment, last: Moment) => Gone
  moves: (moment: Moment, last: Moment, now: Found<Name>) => EquationChange<Name>
  sources: EquationSource<Name, Moment>[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function followed<Name extends string, Moment extends object>(
  moments: Moment[],
  names: readonly Name[],
  { starts, gone, moves, sources }: Followed<Name, Moment>,
): Found<Name>[] {
  const [first, ...rest] = moments
  if (!first) return []
  const errors = new Map<Name, Lasting>()
  const learnErrors = (moment: Moment): void => {
    for (const told of sources.map((source) => source.errors(moment)))
      for (const name of names) {
        const error = told[name]
        if (error) errors.set(name, error)
      }
  }
  for (const moment of moments.toReversed()) learnErrors(moment)
  const begun = starts(first)
  const equations = new Equations<Name>(
    names
      .filter((name) => begun[name] ?? errors.has(name))
      .map((name) => [name, begun[name] ?? { is: 0, off: errors.get(name)?.off ?? 0 }]),
  )
  const hear = (moment: Moment): void => {
    for (const source of sources) for (const says of source.says(moment, equations.now)) equations.hear(says)
  }
  hear(first)
  let last = first
  for (const moment of rest) {
    learnErrors(moment)
    const { becomes, grows } = moves(moment, last, equations.now)
    const by = gone(moment, last)
    const stays = [...errors].map(([name, error]) => staysOf(name, error, by))
    equations.move({
      becomes: [...becomes, ...stays.flatMap((one) => one.becomes)],
      grows: [...grows, ...stays.flatMap((one) => one.grows)],
    })
    hear(moment)
    last = moment
  }
  return equations.lookedBack()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function staysOf<Name extends string>(
  name: Name,
  { off, lasts, isByMetres, drifts = 0 }: Lasting,
  { seconds, metres }: Gone,
): EquationChange<Name> {
  const share = Math.exp(-(isByMetres ? metres : seconds) / lasts)
  return {
    becomes: [[name, name, share]],
    grows: [[name, name, square(off) * (1 - square(share)) + square(drifts) * seconds]],
  }
}

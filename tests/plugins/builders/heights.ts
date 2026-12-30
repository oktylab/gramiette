import type { HeightSaid } from '@/rules/activity/height/HeightSaid'

type Said = Partial<Pick<HeightSaid, 'air' | 'satellites' | 'map' | 'isAfterBreak' | 'along' | 'acc'>>

// What is said of the height once a second, by somebody who goes 1.4 m in each.
export const heightsSaid = (seconds: number, at: (t: number) => Said): HeightSaid[] =>
  Array.from({ length: seconds }, (_, t) => ({
    i: t,
    t,
    along: 1.4 * t,
    acc: 5,
    air: null,
    satellites: null,
    map: null,
    isAfterBreak: false,
    ...at(t),
  }))

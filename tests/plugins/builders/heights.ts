import type { HeightSaid } from '@/rules/activity/height/heightSaid'

type Said = Partial<Pick<HeightSaid, 'air' | 'satellites' | 'map' | 'isAfterBreak' | 'along' | 'acc'>>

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

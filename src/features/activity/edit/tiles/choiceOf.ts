import type { Choice } from './saidOn'
import type { Tile } from './tilesOf'

// Which of the choices a tile is already; null where nobody made one. Nobody removed a pause, or what a jump left open.
export const choiceOf = ({ is, name }: Pick<Tile, 'is' | 'name'>): Choice | null =>
  is === 'guess' || name === 'pause' || name === 'jump' ? null : is

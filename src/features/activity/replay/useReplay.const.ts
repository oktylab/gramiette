import { neverChanges } from '@/page/app/neverChanges'

export const NOT_PLAYING = { subscribe: neverChanges, now: (): null => null }

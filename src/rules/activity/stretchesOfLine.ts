import type { Stretch, Track } from '@/domain/activity'
import { fixesOfLine } from './fixesOfLine'
import { measureTrack } from './measureTrack'
import { wayOf } from './wayOf'

// The stretches of a line that an earlier version kept, with the heights just as the phone had said them.
export const stretchesOfLine = (track: Track): Stretch[] =>
  measureTrack(wayOf(fixesOfLine(track)).track ?? track).stretches

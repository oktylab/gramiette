import type { Activity } from '@/contracts/activities'

// Somebody whose place is known went 0 metres; without a place nothing is known.
export const metresOf = ({ distanceM, track }: Activity): number | null => distanceM || (track ? 0 : null)

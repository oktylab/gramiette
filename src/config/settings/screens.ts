import { z } from 'zod'
import { ACCENT_IDS, DEFAULT_ACCENT } from '@/config/accent'
import type { Layout, SavedLayout } from '@/config/cardLayout'
import { type Overview, overviewToKeep } from '@/config/overviewLayout'
import { progressLayout } from '@/config/progressLayout'
import { todayLayout } from '@/config/todayLayout'
import { listOf } from './checks'
import { own, type OwnSpec, type Specs } from './define'

const cards = listOf(24, 24)

// The cards of a page: null is the order they come in, and a card that is not known goes.
const arranged = (cleaned: (saved: SavedLayout) => Layout<string>): OwnSpec<SavedLayout | null> =>
  own<SavedLayout | null>({
    default: null,
    check: z
      .object({ order: cards, hidden: cards })
      .transform((saved) => {
        const { order, hidden } = cleaned(saved)
        return { order, hidden }
      })
      .nullable(),
  })

export const SCREENS = {
  accent: { kind: 'choice', options: ACCENT_IDS, default: DEFAULT_ACCENT },
  today: arranged(todayLayout),
  stats: arranged(progressLayout),
  overview: own<Overview | null>({
    default: null,
    check: z
      .object({ tiles: listOf(24, 40), more: listOf(120, 40).optional(), compact: z.boolean().optional() })
      .transform(overviewToKeep)
      .nullable(),
  }),
  showMicronutrients: own<string[]>({
    default: ['sodium', 'potassium', 'calcium', 'magnesium', 'iron', 'zinc', 'vitamin_c', 'vitamin_d'],
    check: listOf(20, 40),
  }),
} as const satisfies Specs

import type { ComponentType } from 'react'
import { DayFacts } from '@/features/today/day/DayFacts'
import { DayNote } from '@/features/today/day/DayNote'
import { Meals } from '@/features/today/meals/Meals'
import type { Open } from '@/features/today/opened'
import { DayOverview } from '@/features/today/overview/DayOverview'

export interface DayCardProps {
  date: string
  onOpen: Open
}

export const CARDS = {
  overview: DayOverview,
  meals: Meals,
  facts: DayFacts,
  note: DayNote,
} satisfies Record<string, ComponentType<DayCardProps>>
export type TodayCard = keyof typeof CARDS

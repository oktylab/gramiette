import { type Layout, layoutOf, type StoredLayout } from './cardLayout'

const CARDS = ['week', 'overview', 'meals', 'fits', 'supplements', 'drinks', 'note'] as const
export type TodayCard = (typeof CARDS)[number]
// Without these two there is no Today.
export const TODAY_FIXED: readonly TodayCard[] = ['overview', 'meals']
// The calories stand in a card and can be switched off alone.
const EXTRAS = ['calories'] as const
export type TodayPart = TodayCard | (typeof EXTRAS)[number]

const TODAY = { cards: CARDS, fixed: TODAY_FIXED, extras: EXTRAS, offAtFirst: ['fits'] as const }

export const todayLayout = (stored: StoredLayout): Layout<TodayCard, TodayPart> => layoutOf(TODAY, stored)

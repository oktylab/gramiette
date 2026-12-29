import { type Layout, layoutOf, type StoredLayout } from './cardLayout'

// The answer of the week first, then the numbers, then the ways to other pages.
// Intake is the one of the drinks: the layouts that people keep call it so.
const CARDS = ['checkin', 'weight', 'energy', 'averages', 'nutrients', 'body', 'intake'] as const
export type ProgressCard = (typeof CARDS)[number]

export const progressLayout = (stored: StoredLayout): Layout<ProgressCard> => layoutOf({ cards: CARDS }, stored)

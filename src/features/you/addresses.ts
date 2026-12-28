import type { MessageKey } from '@/i18n'

interface Page {
  title: MessageKey
  /** the page its Back leads to; without one, You */
  up?: PageId
}

export type PageId =
  | 'goal'
  | 'how'
  | 'maths'
  | 'targets'
  | 'history'
  | 'body'
  | 'meals'
  | 'notifications'
  | 'general'
  | 'food'
  | 'allergens'
  | 'sources'
  | 'data'
  | 'help'
  | 'licences'

// Each is a page of its own at /settings/<id>.
export const PAGES: Record<PageId, Page> = {
  goal: { title: 'you.goal' },
  how: { title: 'you.how', up: 'goal' },
  maths: { title: 'you.maths', up: 'how' },
  targets: { title: 'you.targets' },
  history: { title: 'you.targets.history', up: 'targets' },
  body: { title: 'you.body' },
  meals: { title: 'you.meals' },
  notifications: { title: 'you.remind' },
  general: { title: 'you.general' },
  food: { title: 'you.food' },
  allergens: { title: 'you.allergens', up: 'food' },
  sources: { title: 'you.sources', up: 'food' },
  data: { title: 'you.data' },
  help: { title: 'you.help' },
  licences: { title: 'you.licences', up: 'help' },
}

// Addresses that shortcuts, reminders and saved links may still use.
const MOVED: Partial<Record<string, PageId>> = {
  person: 'body',
  rings: 'general',
  stats: 'general',
  look: 'general',
  drinks: 'targets',
  training: 'targets',
  split: 'targets',
  formulas: 'maths',
  connections: 'data',
  privacy: 'help',
}

export const PAGE_IDS = [...Object.keys(PAGES), ...Object.keys(MOVED)]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function pageOf(id: string): PageId {
  return isPage(id) ? id : (MOVED[id] ?? 'goal')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isPage(id: string): id is PageId {
  return Object.hasOwn(PAGES, id)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function pageHref(id: PageId): string {
  return `/settings/${id}`
}

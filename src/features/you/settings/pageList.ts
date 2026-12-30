import type { MessageKey } from '@/i18n'

export const PAGES: Record<PageId, Page> = {
  plan: { title: 'you.plan.mine' },
  how: { title: 'you.how', up: 'plan' },
  history: { title: 'you.history', up: 'plan' },
  body: { title: 'you.body' },
  meals: { title: 'you.meals' },
  notifications: { title: 'you.remind' },
  look: { title: 'you.look' },
  general: { title: 'you.general' },
  food: { title: 'you.food' },
  allergens: { title: 'you.allergens', up: 'food' },
  sources: { title: 'you.sources', up: 'food' },
  data: { title: 'you.data' },
  maps: { title: 'you.maps', up: 'data' },
  help: { title: 'you.help' },
  licences: { title: 'you.licences', up: 'help' },
}

const MOVED: Partial<Record<string, PageId>> = {
  person: 'body',
  rings: 'general',
  stats: 'general',
  goal: 'plan',
  targets: 'plan',
  drinks: 'plan',
  training: 'plan',
  split: 'plan',
  maths: 'how',
  formulas: 'how',
  connections: 'data',
  privacy: 'help',
}

export const PAGE_IDS = [...Object.keys(PAGES), ...Object.keys(MOVED)]

interface Page {
  title: MessageKey
  up?: PageId
}

export type PageId =
  | 'plan'
  | 'how'
  | 'history'
  | 'body'
  | 'meals'
  | 'notifications'
  | 'look'
  | 'general'
  | 'food'
  | 'allergens'
  | 'sources'
  | 'data'
  | 'maps'
  | 'help'
  | 'licences'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function pageOf(id: string): PageId {
  return isPage(id) ? id : (MOVED[id] ?? 'plan')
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

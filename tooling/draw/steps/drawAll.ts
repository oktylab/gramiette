import { apiEngine } from '@/frontend/services/api/ApiEngine'
import { ask } from '@/frontend/services/api/apiRequest'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import type { Locale } from '@/shared/enums/locales'
import { activities } from '@/shared/schemas/activity/activities'
import { loggedFoods } from '@/shared/schemas/diary/loggedFoods'
import { profile } from '@/shared/schemas/profile/profile'
import { addDays } from '@/shared/utils/days'
import { ROOT } from '../../system/config/paths'
import { readWiki } from '../../wiki/steps/readWiki'
import { HOST, SAMPLE_DAYS } from '../config/samples'
import { Drawing, type Drawn } from './Drawing'
import { fillMonth } from './fillMonth'
import { moments, type Samples } from './moments'
import { allPages } from './pages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Answer = (request: Request) => Promise<Response>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface DrawnPage {
  path: string
  locale: Locale
  waiting: string
  there: string
  errors: string[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface DrawnApp {
  pages: DrawnPage[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function drawAll(answer: Answer): Promise<DrawnApp> {
  const before = { ofApp: apiEngine.fetch, fetch }
  const { pages: wiki, refs } = readWiki(ROOT)
  Object.assign(apiEngine, { fetch: (path: string, init?: RequestInit) => answer(new Request(HOST + path, init)) })
  globalThis.fetch = (address) =>
    Promise.resolve(Response.json({ pages: String(address).includes('/fr.') ? wiki.fr : wiki.en, refs }))
  try {
    const samples = await fill()
    return { pages: [...(await drawIn('en', samples)), ...(await drawIn('fr', samples))] }
  } finally {
    Object.assign(apiEngine, { fetch: before.ofApp })
    globalThis.fetch = before.fetch
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function fill(): Promise<Samples> {
  const { recipe } = await fillMonth()
  const today = clockCalendar.localISO()
  const { items } = await ask(activities.list, { query: { from: addDays(today, -SAMPLE_DAYS), to: today } })
  const { items: eaten } = await ask(loggedFoods.recent, {})
  const [activity, food] = [items.at(0)?.id, eaten.at(0)?.id]
  if (!activity || !food) throw new Error('the samples have no activity or no food')
  return { recipe, activity, food }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function drawIn(locale: Locale, samples: Samples): Promise<DrawnPage[]> {
  const { item: user } = await ask(profile.get, {})
  const drawing = new Drawing({ ...user, locale })
  const pages = [...(await allPages({ id: samples.recipe })), ...moments(samples)]
  const drawn: Drawn[] = []
  for (const { page, address } of pages) drawn.push(await drawing.there(page, address))
  return pages.map(({ page, address }, i) => ({
    path: address.path,
    locale,
    waiting: drawing.waiting(page, address),
    there: drawn[i]?.html ?? '',
    errors: drawn[i]?.errors ?? [],
  }))
}

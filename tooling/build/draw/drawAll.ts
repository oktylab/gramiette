import { activities } from '../../../src/contracts/activities'
import { habits } from '../../../src/contracts/habits'
import { profile } from '../../../src/contracts/profile'
import { addDays } from '../../../src/domain/days'
import type { Locale } from '../../../src/domain/locales'
import { engine } from '../../../src/page/api/engine'
import { ask } from '../../../src/page/api/request'
import { localISO } from '../../../src/page/format/days'
import { looks } from '../../../src/page/wait/LookMemory'
import type { Part } from '../../../src/page/wait/shapes'
import { readWiki } from '../wiki.mjs'
import { fillMonth } from './samples.mjs'
import { Drawing, type Drawn } from './Drawing'
import { looksIn } from './looksIn'
import { moments, type Samples } from './moments'
import { allPages } from './pages'

export interface DrawnPage {
  path: string
  locale: Locale
  waiting: string
  there: string
  errors: string[]
}

export interface DrawnApp {
  pages: DrawnPage[]
  looks: Record<Locale, Record<string, Part[]>>
}

const DAYS = 40

const HOST = 'http://localhost'

type Answer = (request: Request) => Promise<Response>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function drawAll(answer: Answer): Promise<DrawnApp> {
  const before = { page: engine.fetch, fetch }
  const { pages: wiki, refs } = await readWiki()
  Object.assign(engine, { fetch: (path: string, init?: RequestInit) => answer(new Request(HOST + path, init)) })
  globalThis.fetch = (address) =>
    Promise.resolve(Response.json({ pages: String(address).includes('/fr.') ? wiki.fr : wiki.en, refs }))
  try {
    const samples = await fill(answer)
    const [en, fr] = [await drawIn('en', samples), await drawIn('fr', samples)]
    return { pages: [...en.pages, ...fr.pages], looks: { en: en.looks, fr: fr.looks } }
  } finally {
    looks.ship({})
    Object.assign(engine, { fetch: before.page })
    globalThis.fetch = before.fetch
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function drawIn(
  locale: Locale,
  samples: Samples,
): Promise<{ pages: DrawnPage[]; looks: Record<string, Part[]> }> {
  const { user } = await ask(profile.get, {})
  const drawing = new Drawing({ ...user, locale })
  const pages = [...(await allPages({ id: samples.id })), ...moments(samples)]
  const drawn: Drawn[] = []
  for (const { page, address } of pages) drawn.push(await drawing.there(page, address))
  const seen = Object.fromEntries(drawn.flatMap(({ html }) => [...looksIn(html)]))
  looks.ship(seen)
  return {
    looks: seen,
    pages: pages.map(({ page, address }, i) => ({
      path: address.path,
      locale,
      waiting: drawing.waiting(page, address),
      there: drawn[i]?.html ?? '',
      errors: drawn[i]?.errors ?? [],
    })),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function fill(answer: Answer): Promise<Samples> {
  const { recipe } = await fillMonth(
    {
      call: async (path, method = 'GET', body) => {
        const sent = await answer(
          new Request(`${HOST}/api/v1${path}`, { method, body: body ? JSON.stringify(body) : null }),
        )
        if (!sent.ok) throw new Error(`${method} ${path}: ${await sent.text()}`)
        return sent.status === 204 ? null : sent.json()
      },
    },
    { locale: 'en' },
  )
  const today = localISO()
  const { items } = await ask(activities.list, { query: { from: addDays(today, -DAYS), to: today } })
  const { items: eaten } = await ask(habits.recent, {})
  const [activity, food] = [items.at(0)?.id, eaten.at(0)?.id]
  if (!activity || !food) throw new Error('the samples have no activity or no food')
  return { id: recipe, activity, food }
}

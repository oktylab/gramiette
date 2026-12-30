import type { ReactElement } from 'react'
import { renderToString } from 'react-dom/server'
import { prerender } from 'react-dom/static'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { Place } from '../../../src/components/ui/wait/Place'
import type { User } from '../../../src/contracts/profile'
import { translator } from '../../../src/i18n'
import { AddressContext } from '../../../src/page/address/AddressContext'
import { answers } from '../../../src/page/api/cache/answers'
import { AppContext } from '../../../src/page/app/AppContext'
import type { App } from '../../../src/page/app/useApp'
import { makeFormat } from '../../../src/page/format/format'
import { areaNames } from '../../../src/page/map/offline/known/areaNames'
import { areaSizes } from '../../../src/page/map/offline/known/areaSizes'

const nothing = (): void => undefined
const ROUTER = {
  push: nothing,
  replace: nothing,
  back: nothing,
  forward: nothing,
  refresh: nothing,
  prefetch: nothing,
  bfcacheId: '',
}
const ONE_PIECE = 1e9
// Every answer comes from the same process.
const MOST_MS = 4000

export interface Drawn {
  html: string
  /** what went wrong in a part of it */
  errors: string[]
}

export interface Address {
  path: string
  params: Record<string, string>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A page of the app as text, drawn without a browser and with the answers of a real engine.
export class Drawing {
  private readonly app: App

  constructor(user: User) {
    const { locale, energyUnit, unitSystem, settings } = user
    const { weekStart, glassSmall, glassLarge } = settings
    const fmt = makeFormat({ locale, energyUnit, unitSystem, weekStart, glasses: [glassSmall, glassLarge] })
    this.app = { user, setUser: nothing, t: translator(locale), fmt }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // With all that it asks for.
  async there(page: ReactElement, address: Address): Promise<Drawn> {
    const errors: string[] = []
    const never = new AbortController()
    const limit = setTimeout(() => never.abort(new Error('something is waited for that never comes')), MOST_MS)
    const { prelude } = await prerender(this.around(page, address), {
      progressiveChunkSize: ONE_PIECE,
      signal: never.signal,
      onError: (error, { componentStack }) => {
        errors.push(`${String(error)}${componentStack?.split('\n')[1] ?? ''}`)
      },
    })
    clearTimeout(limit)
    return { html: await new Response(prelude).text(), errors: [...new Set(errors)] }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The first moment: nothing was ever asked, and nothing comes.
  waiting(page: ReactElement, address: Address): string {
    const { get, ask } = answers
    const never = new Promise<void>(nothing)
    Object.assign(answers, { get: () => ({ error: null }), ask: () => never })
    const kept = [areaNames, areaSizes]
    for (const one of kept) Object.assign(one, { get: () => undefined, load: () => never })
    try {
      return renderToString(this.around(page, address))
    } finally {
      Object.assign(answers, { get, ask })
      // what the class does is there again
      for (const one of kept) for (const name of ['get', 'load']) Reflect.deleteProperty(one, name)
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private around(page: ReactElement, { path }: Address): ReactElement {
    const { pathname, search } = new URL(path, 'http://localhost')
    return (
      <AppContext.Provider value={this.app}>
        <AppRouterContext.Provider value={ROUTER}>
          <AddressContext value={{ path: pathname, query: search.slice(1) }}>
            {/* as every page stands in the app */}
            <Place name={null}>{page}</Place>
          </AddressContext>
        </AppRouterContext.Provider>
      </AppContext.Provider>
    )
  }
}

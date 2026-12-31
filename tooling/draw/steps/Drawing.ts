import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { createElement as draw, type ReactElement } from 'react'
import { renderToString } from 'react-dom/server'
import { prerender } from 'react-dom/static'
import { UiWaiting } from '@/frontend/components/ui/wait/UiWaiting'
import { type App, AppContext } from '@/frontend/hooks/app/useApp'
import { AppAddressContext } from '@/frontend/hooks/app/useAppPath'
import { makeFormat } from '@/frontend/utils/format/formatMakeFormat'
import { translator } from '@/shared/i18n/language/translator'
import type { User } from '@/shared/schemas/profile/profile'
import { DRAWING, ROUTER } from '../config/drawing'
import { queryClient } from '@/frontend/queries/queryClient'
import { wikiQueries } from '@/frontend/queries/wikiQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface Drawn {
  html: string
  errors: string[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface Address {
  path: string
  params: Record<string, string>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class Drawing {
  private readonly app: App

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(user: User) {
    const { locale, energyUnit, unitSystem, settings } = user
    const { weekStart, glassSmall, glassLarge } = settings
    const fmt = makeFormat({ locale, energyUnit, unitSystem, weekStart, glasses: [glassSmall, glassLarge] })
    this.app = { user, t: translator(locale), fmt }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async there(page: ReactElement, address: Address): Promise<Drawn> {
    const errors: string[] = []
    const never = new AbortController()
    const limit = setTimeout(
      () => never.abort(new Error('something is waited for that never comes')),
      DRAWING.longestWait,
    )
    const { prelude } = await prerender(this.around(page, address, queryClient), {
      progressiveChunkSize: DRAWING.onePiece,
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
  waiting(page: ReactElement, address: Address): string {
    onlineManager.setOnline(false)
    try {
      const empty = new QueryClient()
      const { queryKey } = wikiQueries.all(this.app.user.locale === 'fr' ? 'fr' : 'en')
      empty.setQueryData(queryKey, queryClient.getQueryData(queryKey))
      return renderToString(this.around(page, address, empty))
    } finally {
      onlineManager.setOnline(true)
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private around(page: ReactElement, { path }: Address, client: QueryClient): ReactElement {
    const { pathname, search } = new URL(path, 'http://localhost')
    const address = { path: pathname, query: search.slice(1) }
    const place = draw(UiWaiting, { children: page })
    const placed = draw(AppAddressContext, { value: address }, place)
    const routed = draw(AppRouterContext.Provider, { value: ROUTER }, placed)
    const known = draw(AppContext.Provider, { value: this.app }, routed)
    return draw(QueryClientProvider, { client }, known)
  }
}

import { useSuspenseQuery } from '@tanstack/react-query'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { Wiki } from '@/frontend/schemas/wiki'
import { wikiQueries } from '@/frontend/queries/wikiQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useWiki(): Wiki {
  const { user } = useApp()
  return useSuspenseQuery(wikiQueries.all(user.locale === 'fr' ? 'fr' : 'en')).data
}

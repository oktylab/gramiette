import { queryOptions } from '@tanstack/react-query'
import type { Sent } from '@/shared/core/endpoint'
import type { DriCode } from '@/shared/enums/nutrients'
import { nutrients } from '@/shared/schemas/nutrients/nutrients'
import { ask } from '@/frontend/services/api/apiRequest'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const nutrientQueries = {
  needs: (date: string) =>
    queryOptions({ queryKey: ['nutrients', 'needs', date], queryFn: () => ask(nutrients.needs, { query: { date } }) }),
  report: (asked: Sent<typeof nutrients.report>['query']) =>
    queryOptions({ queryKey: ['nutrients', 'report', asked], queryFn: () => ask(nutrients.report, { query: asked }) }),
  history: (code: DriCode, asked: Sent<typeof nutrients.history>['query']) =>
    queryOptions({
      queryKey: ['nutrients', 'history', code, asked],
      queryFn: () => ask(nutrients.history, { params: { code }, query: asked }),
    }),
  sources: (code: DriCode, asked: Sent<typeof nutrients.sources>['query']) =>
    queryOptions({
      queryKey: ['nutrients', 'sources', code, asked],
      queryFn: () => ask(nutrients.sources, { params: { code }, query: asked }),
    }),
}

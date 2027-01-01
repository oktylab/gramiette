import { QueryObserver } from '@tanstack/react-query'
import { onTestFinished, vi } from 'vitest'
import { queryClient } from '@/frontend/queries/queryClient'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const MOST_WAITS = 200

const COMES = new Set(['success', 'error'])

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function endLoops(): void {
  let waits = 0
  onTestFinished(
    queryClient.getQueryCache().subscribe((event) => {
      if (event.type === 'updated' && COMES.has(event.action.type)) waits = 0
    }),
  )
  const { fetchOptimistic } = QueryObserver.prototype
  vi.spyOn(QueryObserver.prototype, 'fetchOptimistic').mockImplementation(function (this: QueryObserver, options) {
    waits += 1
    if (waits <= MOST_WAITS) return fetchOptimistic.call(this, options)
    throw new Error(`the page draws itself again and again while it waits for ${JSON.stringify(options.queryKey)}`)
  })
}

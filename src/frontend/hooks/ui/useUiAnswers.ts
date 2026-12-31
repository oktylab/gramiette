import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useReducer } from 'react'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useUiAnswers(): void {
  const client = useQueryClient()
  const [, drawAgain] = useReducer((answers: number) => answers + 1, 0)
  useEffect(
    () =>
      client.getQueryCache().subscribe((event) => {
        if (event.type !== 'updated' || !['success', 'error'].includes(event.action.type)) return
        if (client.isFetching({ predicate: ({ state }) => state.status === 'pending' }) === 0) drawAgain()
      }),
    [client],
  )
}

import { QUERY_TIMES } from '@/frontend/config/query/queryTimes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function mapInTime<T>(ask: (signal: AbortSignal) => Promise<T>): Promise<T | null> {
  const end = new AbortController()
  let isOver: ReturnType<typeof setTimeout> | undefined
  const tooLate = new Promise<null>((resolve) => {
    isOver = setTimeout(() => {
      end.abort()
      resolve(null)
    }, QUERY_TIMES.areaMs)
  })
  try {
    return await Promise.race([ask(end.signal), tooLate])
  } catch {
    return null
  } finally {
    clearTimeout(isOver)
  }
}

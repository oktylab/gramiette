import { log } from '@/shared/core/Log'
import type { LogCrossing } from '@/shared/core/LogCrossing'
import type { Db } from './Database'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function loggedDatabase(db: Db, crossing: LogCrossing | null): Db {
  const { session } = db._
  const prepare: typeof session.prepareQuery = (query, ...more) => {
    const prepared = session.prepareQuery(query, ...more)
    const execute = prepared.execute.bind(prepared)
    prepared.execute = async (values) => {
      const startedAt = performance.now()
      const rows = await execute(values)
      const ms = Math.round(performance.now() - startedAt)
      log.step(crossing, 'sql', nameOf(query.sql), { ms, rows: countOf(rows) })
      return rows
    }
    return prepared
  }
  return replaced(db, 'session', replaced(session, 'prepareQuery', prepare))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function replaced<T extends object>(whole: T, name: string, by: unknown): T {
  return new Proxy(whole, {
    get: (of, key, self): unknown => (key === name ? by : Reflect.get(of, key, self)),
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function nameOf(sql: string): string {
  const [verb = ''] = /\w+/.exec(sql) ?? []
  const tables = [...sql.matchAll(/\b(?:from|join|into|update)\s+"(\w+)"/g)].map(([, table = '']) => table)
  return [verb.toLowerCase(), [...new Set(tables)].join(', ')].filter(Boolean).join(' ')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function countOf(answer: unknown): number {
  const rows = typeof answer === 'object' && answer && 'rows' in answer ? answer.rows : answer
  return Array.isArray(rows) ? rows.length : 0
}

import type * as pglite from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { vi } from 'vitest'

export async function pgliteWithSearch(): Promise<object> {
  const real = await vi.importActual<typeof pglite>('@electric-sql/pglite')
  class WithSearch extends real.PGlite {
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    constructor(options: object) {
      super({ ...options, extensions: { pg_trgm } })
    }
  }
  return { ...real, PGlite: WithSearch }
}

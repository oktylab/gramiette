import type * as pglite from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { vi } from 'vitest'

// The app takes the search extension from a file it was built with, and a test from the package:
// vi.mock('@electric-sql/pglite', async () => (await import('../../../stubs/pgliteWithSearch')).pgliteWithSearch())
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

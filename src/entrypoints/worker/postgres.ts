import { PGlite } from '@electric-sql/pglite'

// The same on the phone and in the tests. Its own defaults are for a server, and this is one person on a phone: a third
// less memory, a faster start.
const CONFIG = {
  shared_buffers: '32MB',
  wal_buffers: '1MB',
  max_connections: '5',
  jit: 'off',
  // reading out of order costs nothing extra here, so an index is worth using
  random_page_cost: '1.1',
  min_wal_size: '32MB',
  max_wal_size: '48MB',
}
export const START_PARAMS = [
  ...PGlite.defaultStartParams,
  ...Object.entries(CONFIG).flatMap(([name, value]) => ['-c', `${name}=${value}`]),
]

// How alike two words must be for the search (operator <%): "protien" still finds "protein".
export async function prepare(pg: PGlite): Promise<void> {
  await pg.exec('set pg_trgm.word_similarity_threshold = 0.45')
}

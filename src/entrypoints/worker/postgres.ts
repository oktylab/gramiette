import { PGlite } from '@electric-sql/pglite'

const CONFIG = {
  shared_buffers: '32MB',
  wal_buffers: '1MB',
  max_connections: '5',
  jit: 'off',
  random_page_cost: '1.1',
  min_wal_size: '32MB',
  max_wal_size: '48MB',
}

export const START_PARAMS = [
  ...PGlite.defaultStartParams,
  ...Object.entries(CONFIG).flatMap(([name, value]) => ['-c', `${name}=${value}`]),
]

export async function prepare(pg: PGlite): Promise<void> {
  await pg.exec('set pg_trgm.word_similarity_threshold = 0.45')
}

export const pg_trgm = {
  name: 'pg_trgm',
  setup: () => Promise.resolve({ bundlePath: new URL('./pg_trgm.bundle', import.meta.url) }),
}

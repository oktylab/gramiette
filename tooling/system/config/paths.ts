import path from 'node:path'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const ROOT = path.resolve(import.meta.dirname, '../../..')

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const PATHS = {
  app: '.build/app',
  dev: '.next/dev',
  firstLoad: '.build/first-load.json',
  engine: 'public/engine',
  wiki: 'public/wiki',
  flags: 'public/flags',
  emoji: 'data/emoji',
  emojiShown: 'public/emoji',
  mapWorker: 'public/map/worker.mjs',
  drawings: '.build/drawn',
  pageChanges: '.build/drawn/changes.txt',
  pagesRecord: 'tests/plugins/drawnPages.json',
  workerSources: '.build/worker-sources.json',
  passedCheck: 'node_modules/.cache/passed-check',
  foods: 'data/foods',
  wikiPages: 'data/wiki',
  migrationRecord: 'tests/plugins/conventions/migrations.json',
  tables: 'src/backend/database/tables',
  migrations: 'src/backend/database/migrations',
  routes: 'src/backend/entrypoints/api/routes',
} as const

const NEXT_FILES = 'src/app/**/{page,layout,error,not-found}.tsx'

const OF_LAYER = {
  app: { files: ['pages'] },
  features: { files: ['pages', 'messages'] },
  components: { files: ['index', 'messages'] },
  page: {},
  map: {},
  rules: {},
  domain: {},
  config: {},
  core: {},
  models: {},
  contracts: {},
  clients: {},
  entrypoints: {},
  services: { only: 'class', suffixes: ['Service'] },
  repositories: { only: 'class', suffixes: ['Repository', 'Memory'] },
}

export const STRUCTURE = Object.entries(OF_LAYER).map(([layer, options]) => ({
  files: [`src/${layer}/**/*.{ts,tsx}`],
  ignores: [NEXT_FILES, '**/*.worker.ts', '**/{worker,mark}.ts', '**/*.d.ts', '**/*.gen.ts'],
  rules: { 'own/file-kind': ['error', options] },
}))

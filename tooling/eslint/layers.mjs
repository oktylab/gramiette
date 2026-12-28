const ENGINE = ['entrypoints/api', 'entrypoints/worker', 'services', 'repositories', 'clients', 'models']
const SCREENS = ['app', 'features', 'components', 'page']

const MAY_IMPORT = {
  core: [],
  domain: ['core'],
  config: ['domain', 'core'],
  rules: ['config', 'domain', 'core'],
  contracts: ['config', 'domain', 'core'],
  // the type of the settings column stands in config
  models: ['config', 'domain', 'core'],
  repositories: ['models', 'config', 'domain', 'core'],
  clients: ['rules', 'config', 'domain', 'core'],
  services: ['repositories', 'clients', 'models', 'rules', 'contracts', 'i18n', 'config', 'domain', 'core'],
  'entrypoints/api': ['services', 'contracts', 'config', 'domain', 'core'],
  'entrypoints/worker': ['entrypoints/api', 'services', 'clients', 'models', 'config', 'domain', 'core'],
  i18n: ['domain', 'core'],
  page: ['contracts', 'rules', 'i18n', 'config', 'domain', 'core'],
  components: ['page', 'contracts', 'rules', 'i18n', 'config', 'domain', 'core'],
  features: ['components', 'page', 'contracts', 'rules', 'i18n', 'config', 'domain', 'core'],
  app: ['features', 'components', 'page', 'i18n', 'config', 'domain', 'core'],
}

const PACKAGES = {
  'drizzle-orm': ['models', 'repositories', 'core', 'entrypoints/worker'],
  '@electric-sql/pglite': ['entrypoints/worker'],
  react: SCREENS,
  next: SCREENS,
}

const WAY_OUT = {
  repositories: 'A repository only asks the database: let the service do the rest.',
  rules: 'A rule is given what it needs: let the service pass it in.',
  contracts: 'A contract only describes: move the calculation to src/rules.',
  clients: 'A client knows one outside service: let the service combine.',
}

export const LAYERS = Object.keys(MAY_IMPORT)

export function layerImports(layer) {
  const forbidden = LAYERS.filter((other) => other !== layer && !MAY_IMPORT[layer].includes(other))
  const side = ENGINE.includes(layer) ? 'the engine' : 'this layer'
  const wayOut = WAY_OUT[layer] ?? `Pass it in, or move it down to where ${side} may see it.`
  const packages = Object.keys(PACKAGES).filter((name) => !PACKAGES[name].includes(layer))
  return [
    ...forbidden.map((other) => ({
      group: [`@/${other}/**`],
      message: `src/${layer} may not know src/${other}. ${wayOut}`,
    })),
    {
      regex: '^\\.\\./(?!\\.\\./\\.\\./data/)',
      message: 'Write @/ for another folder; ./ is for a file beside this one.',
    },
    ...packages.map((name) => ({
      group: [name, `${name}/*`],
      message: `${name} is for src/${PACKAGES[name].join(', src/')} only.`,
    })),
  ]
}

export const featureImports = (feature) => [
  {
    group: ['@/features/*/**', `!@/features/${feature}/**`],
    message: 'Take only what the other feature exports from its index, or move the part to src/components.',
  },
]

export const sharedImports = [
  { group: ['@/features/**', '../features/**'], message: 'A shared part may not know a feature.' },
]

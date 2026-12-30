import { readFileSync } from 'node:fs'

const ENGINE = ['entrypoints/api', 'entrypoints/worker', 'services', 'repositories', 'clients', 'models']
const SCREENS = ['app', 'features', 'components', 'page']

// The tests read the same table. Models may see config, because the type of the settings column stands there.
const MAY_IMPORT = JSON.parse(readFileSync(new URL('layers.json', import.meta.url), 'utf8'))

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
      regex: '^\\.\\./',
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

// A tap is answered at once.
export const pageImports = [
  {
    group: ['next/link', 'next/navigation'],
    message:
      'Open a page with <PageLink>, openPage or goBack, and read the address with usePath and useQuery: the router of Next lets everything else go first, and a tap would wait.',
  },
]

// One system shows that something is on its way, and no screen makes a shape or a case of its own for it.
export const waitImports = [
  {
    group: ['@/components/ui/wait/**'],
    message: 'Take Waits, Later or OwnPlace from @/components/ui: the shape of what is in them comes by itself.',
  },
  {
    group: ['react'],
    importNames: ['Suspense'],
    message: 'Put <Waits name="…"> around the part that asks for data: it shows its shape, an error, and tries again.',
  },
  {
    group: ['@/page/api/cache/**'],
    message: 'Ask with useData, as if the answer were there, or with useLater for what may appear afterwards.',
  },
]

export const sharedImports = [
  { group: ['@/features/**', '../features/**'], message: 'A shared part may not know a feature.' },
]

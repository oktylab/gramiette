import type { TSESLint } from '@typescript-eslint/utils'
import { readdirSync } from 'node:fs'
import { inRoot } from '../../system/tools/files'
import {
  FAMILY_IMPORTS,
  type ImportPattern,
  LAZY_IMPORTS,
  PAGE_IMPORTS,
  SETUP_IMPORTS,
  WAIT_IMPORTS,
} from '../config/imports'
import { BELOW, LAYERS, NEVER, ORDER, PACKAGES, ROOTS, SAYS_ORDER, type Side, WAY_OUT } from '../config/layers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Config = TSESLint.FlatConfig.Config

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mayImport(layer: string): string[] {
  if (layer === 'app') return LAYERS.filter((other) => sideOf(other) !== 'backend')
  const side = sideOf(layer)
  if (!side) return []
  const own = foldersOf(side)
  const reached = [...own.slice(0, own.indexOf(layer) + 1), ...BELOW[side].flatMap(foldersOf)]
  const isMute = side === 'backend' && layer !== 'backend/services'
  return reached.filter((other) => !isIn(other, [...(NEVER[layer] ?? []), ...(isMute ? ['shared/i18n'] : [])]))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function layerScopes(): Config[] {
  const features = readdirSync(inRoot('src/frontend/features'))
  return [
    ...LAYERS.filter((layer) => !layer.includes('*')).map((layer) => ({
      files: [`src/${layer}/**/*.{ts,tsx}`],
      rules: only([...layerImports(layer), ...ofScreens(layer)]),
    })),
    ...features.flatMap((name) =>
      LAYERS.filter((layer) => layer.includes('*')).map((layer) => ({
        files: [`src/${layer.replace('*', name)}/**/*.{ts,tsx}`],
        rules: only([
          ...layerImports(layer, name),
          otherFeatures(name),
          ...ofScreens(layer, name),
          ...(name === 'setup' ? [SETUP_IMPORTS] : []),
        ]),
      })),
    ),
    {
      files: ['src/frontend/components/ui/**/*.{ts,tsx}'],
      rules: only([...layerImports('frontend/components'), PAGE_IMPORTS]),
    },
    { files: ['src/frontend/components/ui/page/UiPageLink.tsx'], rules: only(layerImports('frontend/components')) },
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function layerImports(layer: string, feature = '*'): ImportPattern[] {
  const may = mayImport(layer)
  const wayOut = WAY_OUT[layer] ?? 'Hand it over from outside, or move what both need further down.'
  const named = (folder: string): string => folder.replace('*', feature)
  return [
    ...LAYERS.filter((other) => !may.includes(other)).map((other) => ({
      group: [`@/${named(other)}/**`],
      message: `src/${named(layer)} takes nothing from src/${named(other)}. ${SAYS_ORDER}. ${wayOut}`,
      allowTypeImports: sideOf(other) === sideOf(layer),
    })),
    { regex: '^\\.\\./', message: 'Write @/ for another folder; ./ is for a file beside this one.' },
    ...packagesFor(layer),
    LAZY_IMPORTS,
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const packagesFor = (layer: string): ImportPattern[] =>
  Object.entries(PACKAGES)
    .filter(([, places]) => !isIn(layer, places) && !places.some((place) => place.startsWith(`${layer}/`)))
    .map(([name, places]) => ({
      regex: `^${name}(?!.*\\.css$)(/|$)`,
      message: `${name} is for src/${places.join(', src/')} only.`,
    }))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const otherFeatures = (feature: string): ImportPattern => ({
  regex: `^@/frontend/features/(?!${feature}/${feature === 'shell' ? '|\\w+/screens/' : ''})`,
  message:
    'No feature knows another: move what both need to the root of src/frontend, or open the other by its address.',
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function ofScreens(layer: string, feature?: string): ImportPattern[] {
  if (!/(components|screens|hooks)$/.test(layer) || feature === 'shell') return []
  const waits = layer === 'frontend/hooks' ? [] : WAIT_IMPORTS
  return [FAMILY_IMPORTS, ...waits, ...(feature === 'setup' ? [] : [PAGE_IMPORTS])]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const only = (patterns: ImportPattern[]): NonNullable<Config['rules']> => ({
  '@typescript-eslint/no-restricted-imports': ['error', { patterns }],
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const foldersOf = (side: Side): string[] => ORDER[side].map((name) => `${ROOTS[side]}/${name}`)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const sideOf = (layer: string): Side | undefined => {
  const sides: Side[] = ['shared', 'backend', 'frontend', 'feature']
  return sides.findLast((side) => layer.startsWith(`${ROOTS[side]}/`))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const isIn = (folder: string, places: readonly string[]): boolean =>
  places.some((place) => folder === place || folder.startsWith(`${place}/`))

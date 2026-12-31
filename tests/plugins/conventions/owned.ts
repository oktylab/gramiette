import path from 'node:path'
import { OWNERS, ownerOf } from '../../../tooling/eslint/scopes/owners'
import { type Exported, type ExportKind, exportsOf } from './exported'
import { list, read } from './tree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const guide = 'docs/guides/code.md'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const rules = [
  'Owner first: a file of the front end begins with the word of its feature, family or system',
  'Exports too: what a file of the front end exports begins with its owner; one function alone is called as its file',
  'Once: a name is exported by one file of the front end with shared, and by one of the back end with shared',
  'A subject: no file name ends in a small word, and a component has four words at most',
  'Texts: the keys of a file of messages begin with one word, and that word is an owner',
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const broken: Record<string, string>[] = [
  { 'src/frontend/config/goodKeys.ts': 'export const GOOD_KEYS = {}\n' },
  { 'src/frontend/utils/charts/chartNearest.ts': 'export interface Point {\n  x: number\n}\n' },
  {
    'src/shared/utils/a.ts': 'export function clamp(): number {\n  return 1\n}\n',
    'src/shared/utils/b.ts': 'export function clamp(): number {\n  return 2\n}\n',
  },
  { 'src/shared/utils/wayOf.ts': 'export function wayOf(): number {\n  return 1\n}\n' },
  { 'src/shared/i18n/messages/screens/today.ts': "export const today = {\n  'act.left': 'Left',\n}\n" },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const FILES =
  'src/frontend/{features/*/,}{components,screens,hooks,queries,services,utils,schemas,config}/**/*.{ts,tsx}'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const FREE = /\.gen\.ts$|components\/(ui|charts)\/index\.ts$|services\/mark\/mark\.ts$/

const SMALL = /(?:Of|On|At|To|In|By|For|With|From|As)$/

const PAIRS = /^src\/(backend\/database\/tables|shared\/schemas)\//

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const problems = (root: string): string[] => [
  ...list(root, FILES)
    .filter((file) => !FREE.test(file))
    .flatMap((file) => ofOwner(root, file)),
  ...twice(root, 'frontend'),
  ...twice(root, 'backend'),
  ...subjects(root),
  ...texts(root),
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function ofOwner(root: string, file: string): string[] {
  const owner = ownerOf(file)
  if (!owner) return [`${file}: neither its folder nor its first word is an owner of tooling/eslint/config/owners.ts`]
  const [base = ''] = path.basename(file).split('.')
  const wanted = named(base, owner, kindOfFile(file, base))
  const name = wanted === base ? [] : [`${file}: belongs to ${owner}: call it ${wanted}`]
  if (/\.(shader|worker)\.ts$/.test(file)) return name
  return [...name, ...exported(exportsOf(root, file), { file, base: wanted, owner })]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface OwnedFile {
  file: string
  base: string
  owner: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function exported(all: Exported[], { file, base, owner }: OwnedFile): string[] {
  const functions = all.filter(({ kind }) => kind === 'function')
  const isAlone = functions.length === 1 && all.every(({ kind }) => kind === 'function' || kind === 'type')
  return all.flatMap(({ name, kind, line }) => {
    if (kind !== 'function') {
      const wanted = named(name, owner, kind)
      return wanted === name ? [] : [`${file}:${line}: ${name} is exported by ${owner}: call it ${wanted}`]
    }
    return isAlone && name !== base ? [`${file}:${line}: holds one function, ${name}: call both ${base}`] : []
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function kindOfFile(file: string, base: string): ExportKind {
  if (/^use[A-Z]/.test(base)) return 'hook'
  return file.endsWith('.tsx') || /^[A-Z]/.test(base) ? 'named' : 'object'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function named(name: string, owner: string, kind: ExportKind): string {
  const large = name.replace(/^use(?=[A-Z])/, '').replace(/^[a-z]/, (first) => first.toUpperCase())
  if (kind === 'constant') {
    const word = owner.toUpperCase()
    return new RegExp(`^${word}(_|$)`).test(name) ? name : `${word}_${name.replace(new RegExp(`^${word}S_`), '')}`
  }
  const isOwned = new RegExp(`^${owner}([A-Z0-9]|$)`).test(large) && !new RegExp(`^${owner}${owner}`).test(large)
  const whole = isOwned ? large : `${owner}${large.replace(new RegExp(`^${owner}s(?=[A-Z]|$)`), '')}`
  if (kind === 'hook') return `use${whole}`
  return kind === 'object' || kind === 'function' ? whole.replace(/^[A-Z]/, (first) => first.toLowerCase()) : whole
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function twice(root: string, side: 'frontend' | 'backend'): string[] {
  const places = new Map<string, Set<string>>()
  for (const file of list(root, `src/{${side},shared}/**/*.{ts,tsx}`)) {
    if (/\/index\.ts$|\.gen\.ts$|\/entrypoints\/api\/routes\//.test(file)) continue
    for (const { name } of exportsOf(root, file)) places.set(name, (places.get(name) ?? new Set()).add(file))
  }
  return [...places].flatMap(([name, files]) => {
    const all = [...files]
    if (all.length < 2 || (all.length === 2 && all.every((file) => PAIRS.test(file)))) return []
    if (side === 'backend' && all.every((file) => file.startsWith('src/shared/'))) return []
    return [`${name} is exported by ${all.join(' and ')}: use one, or say in each name what is different`]
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function subjects(root: string): string[] {
  const parts = list(root, 'src/frontend/**/components/**/*.tsx').flatMap((file) => {
    const words = path.basename(file, '.tsx').match(/[A-Z][a-z0-9]*/g) ?? []
    return words.length > 4 ? [`${file}: has ${words.length} words, four are the most`] : []
  })
  const files = list(root, 'src/{frontend,backend,shared}/**/*.ts').flatMap((file) => {
    const base = path.basename(file, '.ts')
    if (/^use[A-Z]|^[A-Z]|[cC]heckIn$/.test(base) || !SMALL.test(base)) return []
    return [`${file}: names a relation and no subject: call it after what it gives`]
  })
  return [...parts, ...files]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const ownerWords = (): string[] =>
  [...Object.values(OWNERS.features), ...Object.values(OWNERS.root)].map((word) => word.toLowerCase())

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function texts(root: string): string[] {
  return list(root, 'src/shared/i18n/messages/{screens,settings}/*.ts').flatMap((file) => {
    const owners = new Map(
      [...read(root, file).matchAll(/^ {2}'([a-z]+)\./gm)].map(([, word = '']): [string, boolean] => [
        word,
        ownerWords().includes(word),
      ]),
    )
    const strangers = [...owners].filter(([, isOwner]) => !isOwner).map(([word]) => word)
    if (strangers.length)
      return [`${file}: no feature or family is called ${strangers.join(' or ')}: begin a key with its owner`]
    return owners.size > 1 ? [`${file}: its keys begin with ${[...owners.keys()].join(' and ')}: one word a file`] : []
  })
}

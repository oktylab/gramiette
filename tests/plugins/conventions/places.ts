import { list } from './tree'

export const guide = 'docs/guides/code.md'

export const rules = [
  'Folders: every file of src/ stands where its layer has a place for it',
  'Depth: a feature and a family have topics, one level deep; a system of src/page, src/map and src/rules may have two',
  'Size: a folder holds at most 15 files',
  'Names: no folder is called utils, helpers, common, shared, misc, lib or types',
]

interface Place {
  files: RegExp
  says: string
}

const PART = '[A-Z][A-Za-z0-9]*'
const SUBJECT = '[a-z][A-Za-z0-9]*'
const CODE = `(${PART}|${SUBJECT}|${SUBJECT}\\.worker)\\.ts`
const SCREEN = `(${PART}\\.tsx|${CODE}|${SUBJECT}\\.css)`
const TOPIC = `(${SUBJECT}/)?`

const PLACES: Record<string, Place> = {
  app: {
    files: new RegExp(
      `^(globals\\.css|styles/${SUBJECT}\\.css|(\\([a-z]+\\)/)?(${PART}|pages)\\.tsx|([a-z()[\\]-]+/)*(page|layout|error|not-found)\\.tsx)$`,
    ),
    says: 'the files Next asks for, pages.tsx, and the styles of the whole app in styles/',
  },
  features: {
    files: new RegExp(`^${SUBJECT}/(${TOPIC}${SCREEN}|pages\\.tsx)$`),
    says: '<feature>/ and one level of topics, with Part.tsx, useThing.ts, Thing.ts, subject.ts, messages.ts and css',
  },
  components: {
    files: new RegExp(
      `^(${SUBJECT}\\.d\\.ts|(ui|charts)/index\\.ts|${SUBJECT}/(${TOPIC}${SCREEN}|${TOPIC}${SUBJECT}\\.gen\\.ts))$`,
    ),
    says: '<family>/ and one level of topics, and an index.ts only in ui/ and charts/',
  },
  page: {
    files: new RegExp(`^(${SUBJECT}\\.d\\.ts|${SUBJECT}/${TOPIC}${CODE})$`),
    says: '<system>/ and one level of topics',
  },
  map: { files: new RegExp(`^${TOPIC}${TOPIC}${CODE}$`), says: 'the map, and a folder for each thing drawn on it' },
  rules: { files: new RegExp(`^${SUBJECT}/${TOPIC}${CODE}$`), says: '<area>/ and one level of topics' },
  clients: { files: new RegExp(`^${SUBJECT}/${CODE}$`), says: '<provider>/' },
  services: { files: new RegExp(`^${SUBJECT}/${PART}Service\\.ts$`), says: '<area>/<Name>Service.ts' },
  repositories: {
    files: new RegExp(`^${SUBJECT}/${PART}(Repository|Memory)\\.ts$`),
    says: '<area>/<Name>Repository.ts, or <Name>Memory.ts for what is kept only while the app is open',
  },
  models: {
    files: new RegExp(`^(${SUBJECT}\\.ts|migrations/(\\d{4}_[a-z0-9_]+\\.sql|meta/[a-z0-9_]+\\.json))$`),
    says: '<table>.ts, and what `npm run db:generate` writes into migrations/',
  },
  contracts: { files: new RegExp(`^${SUBJECT}\\.ts$`), says: '<resource>.ts' },
  domain: { files: new RegExp(`^${SUBJECT}\\.ts$`), says: '<subject>.ts' },
  config: {
    files: new RegExp(`^((energy|settings)/)?${SUBJECT}\\.ts$`),
    says: '<subject>.ts, in energy/ for the energy model and in settings/ for what a person chooses',
  },
  core: { files: new RegExp(`^${CODE}$`), says: '<Class>.ts or <subject>.ts' },
  entrypoints: {
    files: new RegExp(
      `^(api/(${SUBJECT}|routes\\.gen|routes/${SUBJECT})|worker/(${PART}|${SUBJECT}|migrations\\.gen)|mark/(moves/)?(${PART}|${SUBJECT}))\\.ts$`,
    ),
    says: 'api/ with routes/<resource>.ts, worker/ and mark/ with the code of their thread',
  },
  i18n: {
    files: new RegExp(`^(${SUBJECT}|messages/(${SUBJECT}|messages\\.gen))\\.ts$`),
    says: 'the languages, and messages/ with the texts no single feature owns',
  },
}

const NO_CODE = ['data']

const MOST = 15

const CROWDED = /^src\/(app|features|components|page|map|rules)\//

const UNCOUNTED = /\/(index|messages|pages)\.tsx?$|\.(gen|d)\.ts$|\.css$/

const VAGUE = /\/(utils?|helpers?|types|common|misc|shared|lib|stuff|new|old)\//

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  const files = list(root, 'src/**/*.*').filter((file) => !NO_CODE.includes(layerOf(file)))
  return [...files.flatMap(misplaced), ...tooFull(files)]
}

const layerOf = (file: string): string => file.split('/').at(1) ?? ''

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function misplaced(file: string): string[] {
  const layer = layerOf(file)
  const place = PLACES[layer]
  if (!place) return [`${file}: src/ has no folder ${layer}/: put it into ${Object.keys(PLACES).join(', ')}`]
  if (VAGUE.test(file)) return [`${file}: name its folder after what it is about`]
  if (place.files.test(file.slice(`src/${layer}/`.length))) return []
  return [`${file}: src/${layer}/ holds ${place.says}`]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function tooFull(files: string[]): string[] {
  const parts = files.filter((file) => CROWDED.test(file) && !UNCOUNTED.test(file))
  return [...Map.groupBy(parts, (file) => file.slice(0, file.lastIndexOf('/')))]
    .filter(([, inside]) => inside.length > MOST)
    .map(([folder, inside]) => `${folder}: ${inside.length} files, ${MOST} are the most: give a topic its own folder`)
}

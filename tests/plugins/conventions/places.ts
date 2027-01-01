import { list } from './tree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const guide = 'docs/guides/code.md'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const rules = [
  'Sides: src/ holds app, frontend, backend and shared, and only the folders this check names',
  'Names: a feature holds screens, components, hooks, services, utils, schemas, config and styles, and nothing else',
  'Areas: what is split by subject has the same seven areas on both sides, and a config of no area stands in system',
  'Either: a folder holds files or folders, never both, but for a single file of the front end',
  'Alone: no subject of the front end has a folder for one file',
  'Together: two files of one subject have a folder',
  'Size: a folder holds at most 20 files, stylesheets apart',
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const broken: Record<string, string>[] = [
  { 'src/lib/sum.ts': '' },
  { 'src/frontend/features/today/lib/sum.ts': '' },
  { 'src/backend/services/system/SystemService.ts': '' },
  { 'src/backend/utils/sum.ts': '', 'src/backend/utils/foods/share.ts': '' },
  { 'src/frontend/config/wiki/wiki.ts': '' },
  { 'src/frontend/config/phone.ts': '', 'src/frontend/config/phoneKeys.ts': '', 'src/frontend/config/ui/uiA.ts': '' },
  Object.fromEntries(Array.from({ length: 21 }, (_, i) => [`src/shared/core/part${i}.ts`, ''])),
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const MOST = 20

const AREA = '(activity|body|diary|energy|foods|nutrients|profile)'
const NAME = '[a-z][A-Za-z0-9]*'
const VALUES = '[a-z][A-Za-z0-9]*(\\.gen)?\\.(ts|json)'
const CODE = '[A-Za-z][A-Za-z0-9]*(\\.(worker|shader|gen))?\\.ts'
const PART = '[A-Z][A-Za-z0-9]*\\.tsx'
const HOOK = 'use[A-Z][A-Za-z0-9]*\\.ts'
const LEVEL = `(${NAME}/)?`
const SUBJECT = /^frontend\/(features\/\w+\/)?(components|hooks|services|utils|schemas|config)\//

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const FEATURE: Record<string, string> = {
  screens: '[A-Z][A-Za-z0-9]*Screen\\.tsx',
  components: `${NAME}/${PART}`,
  hooks: LEVEL + HOOK,
  services: LEVEL + CODE,
  utils: LEVEL + CODE,
  schemas: LEVEL + CODE,
  config: LEVEL + CODE,
  styles: `${LEVEL}${NAME}\\.css`,
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const PLACES: Record<string, string> = {
  app: '(\\([a-z]+\\)/)?([a-z]+/|\\[[a-zA-Z]+\\]/)*(page|layout|error|not-found)\\.tsx',
  'shared/core': CODE,
  'shared/enums': CODE,
  'shared/utils': CODE,
  'shared/config': `(${AREA}|settings|system)/${VALUES}`,
  'shared/schemas': `${AREA}/${CODE}`,
  'shared/calculations': `${AREA}/${LEVEL}${CODE}`,
  'shared/i18n': `(language|messages/(app|screens|settings))/${CODE}`,
  'backend/core': CODE,
  'backend/config': `(${AREA}|system)/${VALUES}`,
  'backend/schemas': `${AREA}/${CODE}`,
  'backend/utils': `(${AREA}/)?${CODE}`,
  'backend/database/tables': CODE,
  'backend/database/postgres': CODE,
  'backend/database/phone': CODE,
  'backend/database/migrations': '(\\d{4}_[a-z0-9_]+\\.sql|meta/[a-z0-9_]+\\.json)',
  'backend/repositories': `${AREA}/[A-Z][A-Za-z0-9]*Repository\\.ts`,
  'backend/services': `${AREA}/[A-Z][A-Za-z0-9]*Service\\.ts`,
  'backend/clients': `${NAME}/${CODE}`,
  'backend/entrypoints/api': `(http|routes/${AREA})/${CODE}`,
  'backend/entrypoints/worker': CODE,
  'frontend/components': `ui/index\\.ts|${NAME}/${LEVEL}${PART}`,
  'frontend/queries': CODE,
  'frontend/hooks': LEVEL + LEVEL + HOOK,
  'frontend/services': LEVEL + LEVEL + CODE,
  'frontend/utils': LEVEL + CODE,
  'frontend/schemas': LEVEL + CODE,
  'frontend/config': LEVEL + VALUES,
  'frontend/styles': `${NAME}\\.css`,
  'frontend/types': `${NAME}\\.d\\.ts`,
  ...Object.fromEntries(Object.entries(FEATURE).map(([kind, files]) => [`frontend/features/*/${kind}`, files])),
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  const files = list(root, 'src/**/*.*').map((file) => file.slice('src/'.length))
  return [...files.flatMap(strayIn), ...mixed(files), ...lonely(files), ...sizes(files)]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function strayIn(file: string): string[] {
  const folder = Object.keys(PLACES).find((place) => new RegExp(`^${place.replace('*', NAME)}/`).test(file))
  if (!folder) return [`src/${file}: src has no such folder: ${Object.keys(PLACES).join(', ')}`]
  const depth = folder.split('/').length
  const rest = file.split('/').slice(depth).join('/')
  const files = PLACES[folder] ?? ''
  return new RegExp(`^(${files})$`).test(rest) ? [] : [`src/${file}: src/${folder} holds files like ${files}`]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function mixed(files: string[]): string[] {
  const inside = files.filter((file) => !/^app\/|\/ui\/index\.ts$|^backend\/database\/migrations\//.test(file))
  const holders = Map.groupBy(inside, folderOf)
  const parents = new Set([...holders.keys()].flatMap((folder) => above(folder)))
  return [...holders]
    .filter(([folder]) => parents.has(folder))
    .flatMap(([folder, beside]) => {
      if (!folder.startsWith('frontend/'))
        return [`src/${folder}: holds files and folders: give the files a folder too`]
      return [...Map.groupBy(beside, subjectOf)]
        .filter(([, same]) => same.length > 1)
        .map(([subject, same]) => `src/${folder}: ${same.length} files are about ${subject}: give them a folder`)
    })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function lonely(files: string[]): string[] {
  return [...Map.groupBy(files, folderOf)]
    .filter(([folder, inside]) => inside.length === 1 && SUBJECT.test(folder))
    .filter(([folder]) => !files.some((file) => folderOf(file).startsWith(`${folder}/`)))
    .map(
      ([folder]) => `src/${folder}: a folder for one file: put it beside the folders, or into the group it belongs to`,
    )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function sizes(files: string[]): string[] {
  const byFolder = Map.groupBy(
    files.filter((file) => !file.endsWith('.css')),
    folderOf,
  )
  return [...byFolder]
    .filter(([, inside]) => inside.length > MOST)
    .map(([folder, inside]) => `src/${folder}: ${inside.length} files, ${MOST} at most: divide it by subject`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const subjectOf = (file: string): string =>
  /^(use)?([A-Z]?[a-z0-9]+)/.exec(file.slice(file.lastIndexOf('/') + 1))?.[2]?.toLowerCase() ?? file

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const folderOf = (file: string): string => file.slice(0, file.lastIndexOf('/'))

const above = (folder: string): string[] => folder.split('/').map((_, i, parts) => parts.slice(0, i).join('/'))

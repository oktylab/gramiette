import { readFileSync } from 'node:fs'
import path from 'node:path'
import { ASKED } from '../asked'
import { exists, list, read } from './tree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const guide = 'docs/guides/tests.md'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const rules = [
  'Opened: every page of the app is opened by a test',
  'Screens: every folder with a page in `src/app/(app)/` has its screen in `shellScreens.ts`, and every screen its folder',
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const TABLE = 'src/frontend/features/shell/services/shellScreens.ts'
const FOLDERS = 'src/app/(app)'
const SETTINGS = 'src/frontend/features/you/config/youPages.ts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const broken: Record<string, string>[] = [
  {
    [TABLE]: "const pages = { '/scan': draw, '/settings/*': draw }\n",
    [SETTINGS]: "export const YOU_PAGES = {\n  plan: { title: 'you.plan' },\n} satisfies Pages\n",
    [`${ASKED}/1-1`]: 'open /settings/plan\n',
  },
  {
    [TABLE]: "const pages = { '/scan': draw }\n",
    [SETTINGS]: 'export const YOU_PAGES = {\n} satisfies Pages\n',
    [`${FOLDERS}/scan/page.tsx`]: '',
    [`${FOLDERS}/wiki/[slug]/page.tsx`]: '',
    [`${ASKED}/1-1`]: 'open /scan\nopen /welcome\n',
  },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  const opened = list(root, `${ASKED}/*`)
    .flatMap((file) => readFileSync(path.join(root, file), 'utf8').split('\n'))
    .filter((line) => line.startsWith('open '))
    .map((line) => line.slice(5))
  const isOpened = (page: string): boolean =>
    opened.some((one) => (page.endsWith('/*') ? one.startsWith(page.slice(0, -1)) : one === page))
  return [
    ...withoutScreen(root),
    ...pagesOf(root)
      .filter((page) => !isOpened(page))
      .map((page) => `${page} is opened by no test: walk through it in tests/frontend/pages/, or take the page out`),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function withoutScreen(root: string): string[] {
  const folders = list(root, `${FOLDERS}/**/page.tsx`).map((file) =>
    `/${path.dirname(file.slice(FOLDERS.length + 1))}`.replace(/^\/\.$/, '/').replace(/\[\w+\]/g, '*'),
  )
  if (!folders.length) return []
  const screens = screensOf(root)
  return [
    ...folders
      .filter((page) => !screens.includes(page))
      .map((page) => `${page} has a folder in ${FOLDERS} and no screen in ${TABLE}: a tap would show nothing`),
    ...screens
      .filter((page) => !folders.includes(page))
      .map((page) => `${page} has a screen in ${TABLE} and no folder in ${FOLDERS}: a link to it would not open`),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function screensOf(root: string): string[] {
  return exists(root, TABLE) ? [...read(root, TABLE).matchAll(/'(\/[\w/*-]*)':/g)].map(([, page = '']) => page) : []
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function pagesOf(root: string): string[] {
  if (!exists(root, TABLE)) return []
  const screens = screensOf(root)
  const [, settings = ''] = /YOU_PAGES = \{\n([\s\S]*?)\n\}/.exec(read(root, SETTINGS)) ?? []
  const listed = [...settings.matchAll(/^ {2}(\w+):/gm)].map(([, page]) => `/settings/${page}`)
  return ['/welcome', ...screens.filter((page) => page !== '/settings/*'), ...listed]
}

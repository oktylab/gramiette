import { readFileSync } from 'node:fs'
import path from 'node:path'
import { ASKED } from '../asked'
import { notReworkedIn } from '../notReworked'
import { exists, list, read } from './tree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const guide = 'docs/guides/tests.md'

export const rules = ['Opened: every page of the app is opened by a test']

const TABLE = 'src/frontend/features/shell/services/shellScreens.ts'
const SETTINGS = 'src/frontend/features/you/config/youPages.ts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const broken: Record<string, string>[] = [
  {
    [TABLE]: "const pages = { '/scan': draw, '/settings/*': draw }\n",
    [SETTINGS]: "export const YOU_PAGES = {\n  plan: { title: 'you.plan' },\n} satisfies Pages\n",
    [`${ASKED}/1-1`]: 'open /settings/plan\n',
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
  const later = notReworkedIn(root).pages
  return [
    ...pagesOf(root)
      .filter((page) => !isOpened(page) && !later.includes(page))
      .map((page) => `${page} is opened by no test: walk through it in tests/frontend/pages/, or take the page out`),
    ...later
      .filter((page) => isOpened(page))
      .map((page) => `tests/plugins/notReworked.json: ${page} is opened now: take it off the list`),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function pagesOf(root: string): string[] {
  if (!exists(root, TABLE)) return []
  const screens = [...read(root, TABLE).matchAll(/'(\/[\w/*-]*)':/g)].map(([, page = '']) => page)
  const [, settings = ''] = /YOU_PAGES = \{\n([\s\S]*?)\n\}/.exec(read(root, SETTINGS)) ?? []
  const listed = [...settings.matchAll(/^ {2}(\w+):/gm)].map(([, page]) => `/settings/${page}`)
  return ['/welcome', ...screens.filter((page) => page !== '/settings/*'), ...listed]
}

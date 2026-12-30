const TAB_ROOTS = ['/', '/activity', '/progress', '/you'] as const

const TASKS = ['/scan', '/contribute', '/recipes/new', '/welcome']

const OPENED_FROM: [string, string][] = [
  ['/add', '/'],
  ['/scan', '/'],
  ['/library', '/you'],
  ['/recipes', '/you'],
  ['/contribute', '/you'],
  ['/nutrients', '/progress'],
  ['/body', '/progress'],
  ['/settings', '/you'],
  ['/wiki', '/you'],
]

export type TabRoot = (typeof TAB_ROOTS)[number]

const isIn = (path: string, page: string): boolean => path === page || path.startsWith(`${page}/`)

export const isRoot = (path: string): boolean => TAB_ROOTS.some((root) => root === path)

export const isTask = (path: string): boolean => TASKS.some((task) => isIn(path, task))

export function tabOf(path: string): string | null {
  if (isRoot(path)) return path
  const root = TAB_ROOTS.find((tab) => tab !== '/' && isIn(path, tab))
  return root ?? OPENED_FROM.find(([page]) => isIn(path, page))?.[1] ?? null
}

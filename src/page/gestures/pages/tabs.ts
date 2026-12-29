// Going from one tab to another is a fade, never a push or a pop.
const TAB_ROOTS = ['/', '/activity', '/progress', '/you']

// One task with an end of its own: no bar, and no space kept for it.
const TASKS = ['/scan', '/contribute', '/welcome']

// Screens without a tab of their own, by the tab they are opened from.
const OPENED_FROM: [string, string][] = [
  ['/calendar', '/'],
  ['/add', '/'],
  ['/scan', '/'],
  ['/library', '/you'],
  ['/recipes', '/you'],
  ['/contribute', '/you'],
  ['/checkin', '/progress'],
  ['/nutrients', '/progress'],
  ['/body', '/progress'],
  ['/settings', '/you'],
  ['/wiki', '/you'],
]

const isIn = (path: string, page: string): boolean => path === page || path.startsWith(`${page}/`)

export const isRoot = (path: string): boolean => TAB_ROOTS.includes(path)

export const isTask = (path: string): boolean => TASKS.some((task) => isIn(path, task))

export function tabOf(path: string): string | null {
  if (isRoot(path)) return path
  const root = TAB_ROOTS.find((tab) => tab !== '/' && isIn(path, tab))
  return root ?? OPENED_FROM.find(([page]) => isIn(path, page))?.[1] ?? null
}

// Going from one tab to another is a fade, never a push or a pop.
const TAB_ROOTS = ['/', '/library', '/progress', '/you']

// One task with an end of its own: no bar, and no space kept for it.
const TASKS = ['/add', '/scan', '/contribute', '/welcome']

// Screens without a tab of their own, by the tab they are opened from.
const OPENED_FROM: [string, string][] = [
  ['/calendar', '/'],
  ['/add', '/'],
  ['/scan', '/'],
  ['/recipes', '/library'],
  ['/supplements', '/library'],
  ['/contribute', '/library'],
  ['/checkin', '/progress'],
  ['/nutrients', '/progress'],
  ['/body', '/progress'],
  ['/settings', '/you'],
  ['/wiki', '/you'],
]

const isIn = (path: string, page: string): boolean => path === page || path.startsWith(`${page}/`)

export const isRoot = (path: string): boolean => TAB_ROOTS.includes(path)

export const isTask = (path: string): boolean => TASKS.some((task) => isIn(path, task))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function tabOf(path: string): string | null {
  if (isRoot(path)) return path
  const root = TAB_ROOTS.find((tab) => tab !== '/' && isIn(path, tab))
  return root ?? OPENED_FROM.find(([page]) => isIn(path, page))?.[1] ?? null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The view a tab was left in, so that a tap on it leads back there. Today is left out: its tab always means this day.
class TabViews {
  private readonly queries = new Map<string, string>()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  remember(path: string, query: string): void {
    if (isRoot(path) && path !== '/') this.queries.set(path, query)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  hrefOf(root: string): string {
    const query = this.queries.get(root)
    return query ? `${root}?${query}` : root
  }
}

export const tabViews = new TabViews()

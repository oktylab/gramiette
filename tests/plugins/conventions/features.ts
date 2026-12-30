import { imports, list, placeFile, read } from './tree'

export const guide = 'docs/guides/screens.md'

export const rules = [
  'Screens: the root of a feature holds at least one <Name>Screen.tsx',
  'Root: what only one topic uses stands in the folder of that topic',
  'Pages: a page.tsx of src/app renders one screen and calls no hook',
]

const TOPIC_OF = /^src\/features\/\w+\/(\w+)\//

const FREE = /(Screen\.tsx|\/(messages|pages)\.tsx?|\.css)$/

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  const files = list(root, 'src/features/**/*.{ts,tsx}')
  return [...withoutScreen(files), ...ofOneTopic(root, files), ...busyPages(root)]
}

const withoutScreen = (files: string[]): string[] =>
  [...Map.groupBy(files, (file) => file.split('/').slice(0, 3).join('/'))]
    .filter(([feature, inside]) => !inside.some((file) => new RegExp(`^${feature}/[A-Z]\\w*Screen\\.tsx$`).test(file)))
    .map(([feature]) => `${feature}: has no <Name>Screen.tsx: a feature is a screen; parts go to src/components`)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function ofOneTopic(root: string, files: string[]): string[] {
  const users = new Map<string, Set<string>>()
  for (const file of list(root, 'src/**/*.{ts,tsx}')) {
    const from = TOPIC_OF.exec(file)?.[1] ?? 'root'
    for (const { to } of imports(root, file)) {
      const used = placeFile(root, to)
      if (used) users.set(used, (users.get(used) ?? new Set()).add(from))
    }
  }
  return files
    .filter((file) => file.split('/').length === 4 && !FREE.test(file))
    .flatMap((file) => {
      const [topic, ...more] = users.get(file) ?? []
      return topic && topic !== 'root' && !more.length ? [`${file}: only ${topic}/ uses it: move it there`] : []
    })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function busyPages(root: string): string[] {
  return list(root, 'src/app/**/page.tsx').flatMap((file) => {
    const screens = imports(root, file).filter(({ to }) => /Screen$/.test(to))
    const isBusy = screens.length > 1 || /\buse[A-Z]\w*\(/.test(read(root, file))
    return isBusy ? [`${file}: only names the screen that stands at this address`] : []
  })
}

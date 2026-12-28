import { exists, imports, list, read } from './tree'

const IN_THE_BROWSER = /^(\/\/.*\n)*'use client'/

// A layout and a page run while the app is built. A component they import that needs the browser says so itself; without
// that line every page fails, and neither the types nor the other tests notice.
export function problems(root: string): string[] {
  return list(root, 'src/app/**/*.tsx')
    .filter((file) => !IN_THE_BROWSER.test(read(root, file)))
    .flatMap((file) =>
      imports(root, file)
        .filter(({ to, type }) => !type && exists(root, `${to}.tsx`) && !IN_THE_BROWSER.test(read(root, `${to}.tsx`)))
        .map(({ to, line }) => `${file}:${line}: ${to}.tsx has to begin with 'use client'`),
    )
}

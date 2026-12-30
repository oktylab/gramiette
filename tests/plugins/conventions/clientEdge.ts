import { exists, imports, list, read } from './tree'

export const guide = 'docs/guides/page.md'

export const rules = [
  "Client: what a layout or a page of src/app takes begins with 'use client', when it does not itself",
]

const IN_THE_BROWSER = /^(\/\/.*\n)*'use client'/

export function problems(root: string): string[] {
  return list(root, 'src/app/**/*.tsx')
    .filter((file) => !IN_THE_BROWSER.test(read(root, file)))
    .flatMap((file) =>
      imports(root, file)
        .filter(({ to, type }) => !type && exists(root, `${to}.tsx`) && !IN_THE_BROWSER.test(read(root, `${to}.tsx`)))
        .map(({ to, line }) => `${file}:${line}: ${to}.tsx has to begin with 'use client'`),
    )
}

import { list, read } from './tree'

export const guide = 'docs/guides/styles.md'

export const rules = [
  'No comments: a reason stands in the guide',
  'Used: a class and a variable of the styles are named by the code or by another rule',
  'One place for colours: all but black and white is written out in `src/app/styles/colours.css` only',
]

const OF_OTHERS = /^(maplibregl|--(color|breakpoint|font)-)/

const COLOUR = /(?<![\w-])(#(?!000\b|fff\b)[\da-f]{3,8}|oklch\((?!from)|rgba?\((?!0, 0, 0,|0 0 0 )|hsla?\()[^;,\n]*/i

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  const files = list(root, 'src/**/*.css').map((file) => ({ file, text: read(root, file) }))
  const code = list(root, 'src/**/*.{ts,tsx}', 'tooling/build/draw/**/*.mjs').map((file) => read(root, file))
  const words = new Set(code.flatMap((text) => text.match(/[a-z][\w-]*/gi) ?? []))
  const asked = new Set([
    ...files.flatMap(({ text }) => text.match(/(?<=var\()--[\w-]+/g) ?? []),
    ...code.flatMap((text) => text.match(/--[\w-]+/g) ?? []),
  ])
  return files.flatMap(({ file, text }) => [
    ...(text.includes('/*') ? [`${file}: has a comment: its reason belongs into ${guide}`] : []),
    ...classesOf(text)
      .filter((name) => !words.has(name))
      .map((name) => `${file}: .${name} is on nothing: delete it`),
    ...(text.match(/--[\w-]+(?=:)/g) ?? [])
      .filter((name) => !OF_OTHERS.test(name) && !asked.has(name))
      .map((name) => `${file}: ${name} is asked for by nothing: delete it`),
    ...(!file.endsWith('/colours.css') && COLOUR.test(text)
      ? [`${file}: writes the colour ${COLOUR.exec(text)?.[0]}: name its purpose in src/app/styles/colours.css`]
      : []),
  ])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function classesOf(text: string): string[] {
  const selectors = text.replaceAll(/\{[^{}]*\}/g, '{}')
  return [...new Set([...selectors.matchAll(/\.([a-z][\w-]*)/gi)].map(([, name = '']) => name))].filter(
    (name) => !OF_OTHERS.test(name),
  )
}

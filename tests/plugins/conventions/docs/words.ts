import { list, read } from '../tree'
import { type Doc, goneIn, isDivider, isPath, type Line, proseOf, ticked } from './text'

const CODE = [
  '{src,tests,tooling,.claude}/**/*.{ts,tsx,mjs,mts,json,css,sql,py,sh}',
  'mobile/android/app/src/main/**/*.{java,xml}',
  'mobile/{android,scripts}/**/*.{gradle,sh}',
  '*.{json,mjs,ts}',
]

const NAME = /^\.?([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*)(?:\(.*\))?$/

const FIELDS = /^(\*\*(Date|Status|Started|Source):\*\*|> DO NOT FOLLOW)/

const SAID_OFTEN = ['none.', '- found:']

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function wordProblems(root: string, docs: Doc[]): string[] {
  const guides = docs.filter(({ file }) => file.startsWith('docs/guides/'))
  return [
    ...docs.flatMap(({ lines }) => proseOf(lines)).flatMap((line) => [...goneIn(root, line), ...dashIn(line)]),
    ...repeated(docs.map(({ lines }) => proseOf(lines))),
    ...unknownNames(root, guides),
  ]
}

const dashIn = ({ at, text }: Line): string[] =>
  /[\u2013\u2014]/.test(text) || / - /.test(text.replace(/^\s*- /, ''))
    ? [`${at}: write a comma, a colon or two sentences instead of a dash`]
    : []

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function repeated(docs: Line[][]): string[] {
  const first = new Map<string, string>()
  return docs.flatMap((lines) =>
    lines.flatMap(({ at, text }, i) => {
      const words = text.trim().replace(/\s+/g, ' ').toLowerCase()
      const isHead = isDivider(text) || isDivider(lines[i + 1]?.text ?? '')
      if (!words || isHead || /^#/.test(words) || FIELDS.test(text) || SAID_OFTEN.includes(words)) return []
      const before = first.get(words)
      if (before) return [`${at}: says what ${before} says: keep it in one place and link to it`]
      first.set(words, at)
      return []
    }),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function unknownNames(root: string, guides: Doc[]): string[] {
  const words = new Set(
    list(root, ...CODE).flatMap((file) => [...read(root, file).matchAll(/[A-Za-z_]\w*/g)].map(([word]) => word)),
  )
  return guides.flatMap(({ lines }) =>
    proseOf(lines).flatMap(({ at, text }) =>
      ticked(text).flatMap((token) => {
        const gone = isPath(token)
          ? undefined
          : NAME.exec(token)?.[1]
              ?.split('.')
              .find((part) => !words.has(part))
        return gone
          ? [`${at}: \`${token}\` names ${gone}, which is nowhere in the code: put it right or take it out`]
          : []
      }),
    ),
  )
}

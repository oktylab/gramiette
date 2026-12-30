import { list, read } from '../tree'
import { isGone, isPath, ticked } from './text'

const ORDER = /^Read `docs\/guides\/[a-z-]+\.md` with the Read tool before any work in .+, questions included\.$/

export interface Pointer {
  file: string
  globs: string[]
  order: string
}

export const pointersIn = (root: string): Pointer[] =>
  list(root, '.claude/rules/*.md').map((file) => {
    const [, head = '', ...body] = read(root, file).split(/^---$/m)
    const globs = [...head.matchAll(/^\s+- "([^"]+)"$/gm)].map((match) => match[1] ?? '')
    return { file, globs, order: body.join('---').trim() }
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function orderedBy(pointers: Pointer[]): Set<string> {
  return new Set(pointers.flatMap(({ order }) => ticked(order)).filter((token) => token.startsWith('docs/guides/')))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function pointerProblems(root: string, pointers: Pointer[]): string[] {
  const guides = pointers.map(({ order }) => ticked(order)[0] ?? '')
  return pointers.flatMap(({ file, globs, order }, i) => {
    const named = ticked(order)
    return [
      ...(globs.length ? [] : [`${file}: starts with the paths: it covers, between two --- lines`]),
      ...(ORDER.test(order)
        ? []
        : [
            `${file}: holds one order: "Read \`docs/guides/<name>.md\` with the Read tool before any work in <folders>, questions included."`,
          ]),
      ...(guides.indexOf(guides[i] ?? '') === i ? [] : [`${file}: ${guides[i]} has a pointer already`]),
      ...globs.filter((glob) => !list(root, glob).length).map((glob) => `${file}: "${glob}" matches no file`),
      ...globs
        .map((glob) => glob.replace(/\*\*$/, ''))
        .filter((place) => !named.includes(place))
        .map((place) => `${file}: name \`${place}\` in the order: the agent is shown the order without its paths`),
      ...named
        .filter((token) => isPath(token) && isGone(root, token))
        .map((token) => `${file}: \`${token}\` does not exist`),
    ]
  })
}

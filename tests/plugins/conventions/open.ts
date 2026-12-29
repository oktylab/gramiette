import open from './open.json'

const OPEN: Record<string, Record<string, number>> = open
const LIST = 'tests/plugins/conventions/open.json'

// What was there before its check stands in one list: how many a file has of each. It only gets shorter. One more fails,
// and so does a number that is higher than what is left.
export function stillOpen(check: string, found: string[]): string[] {
  const known = OPEN[check] ?? {}
  const byFile = Map.groupBy(found, (problem) => problem.split(':', 1)[0] ?? '')
  const more = [...byFile].flatMap(([file, ones]) => (ones.length > (known[file] ?? 0) ? ones : []))
  const less = Object.entries(known).flatMap(([file, count]) => {
    const left = byFile.get(file)?.length ?? 0
    return left < count ? [`${LIST}: ${file} has ${left} of these left, and not ${count}: say so there`] : []
  })
  return [...more, ...less]
}

export const openCount = (): number =>
  Object.values(OPEN)
    .flatMap((files) => Object.values(files))
    .reduce((sum, count) => sum + count, 0)

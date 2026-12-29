// Around a whole run: the conventions before the first test, and after the last what no test asked. Reading all of the
// code takes a second, as long as one file of tests takes, so a run that names its files goes without.
import { rmSync } from 'node:fs'
import type { TestProject } from 'vitest/node'
import { ASKED } from '../asked'

const PART = /^(tests\/|src\/|related$|--?t(estNamePattern)?\b|--(project|shard|changed)\b)/

export default async function setup(project: TestProject): Promise<(() => Promise<void>) | undefined> {
  if (process.argv.some((word) => PART.test(word))) return undefined
  const { ROOT, report } = await import('./run')
  const found = report()
  if (found) throw new Error(`the conventions stopped this run\n\n${found}\n`)
  rmSync(ASKED, { recursive: true, force: true })
  return async () => {
    // a test that failed may not have come to its question
    if (!project.vitest.state.getTestModules().every((module) => module.ok())) return
    const { problems } = await import('./asked')
    const { stillOpen } = await import('./open')
    const left = stillOpen('What tests ask', await problems(ROOT))
    if (left.length) throw new Error(`what tests ask: ${left.length} to fix\n  - ${left.join('\n  - ')}\n`)
  }
}

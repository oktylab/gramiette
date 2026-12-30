// Around a whole run: the conventions, and what no test asked. Both are told after the last test, so that one run finds all
// there is to fix. Reading all of the code takes a second, as long as one file of tests takes, so a run that names its files
// goes without.
import { rmSync } from 'node:fs'
import type { TestProject } from 'vitest/node'
import { ASKED } from '../asked'

const PART = /^(tests\/|src\/|related$|--?t(estNamePattern)?\b|--(project|shard|changed)\b)/

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default async function setup(project: TestProject): Promise<(() => Promise<void>) | undefined> {
  if (process.argv.some((word) => PART.test(word))) return undefined
  const { ROOT, report } = await import('./run')
  const found = report()
  rmSync(ASKED, { recursive: true, force: true })
  return async () => {
    const left = await unasked(project, ROOT)
    const all = [found && `the conventions\n\n${found}`, left].filter(Boolean)
    if (all.length) throw new Error(`${all.join('\n\n')}\n`)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function unasked(project: TestProject, root: string): Promise<string> {
  // a test that failed may not have come to its question
  if (!project.vitest.state.getTestModules().every((module) => module.ok())) return ''
  const { problems } = await import('./asked')
  const left = await problems(root)
  return left.length ? `what tests ask: ${left.length} to fix\n  - ${left.join('\n  - ')}` : ''
}

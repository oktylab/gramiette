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
  if (!project.vitest.state.getTestModules().every((module) => module.ok())) return ''
  const { guide, problems } = await import('./asked')
  const left = await problems(root)
  return left.length ? `what tests ask: ${left.length} to fix, ${guide} says why\n  - ${left.join('\n  - ')}` : ''
}

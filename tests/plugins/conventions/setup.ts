import { rmSync } from 'node:fs'
import type { TestProject } from 'vitest/node'
import { ask } from '../../../tooling/system/tools/programs'
import { ASKED } from '../asked'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const PART = /^(tests\/|src\/|related$|--?t(estNamePattern)?\b|--(project|shard|changed)\b)/

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default function setup(project: TestProject): (() => Promise<void>) | undefined {
  if (process.argv.some((word) => PART.test(word))) return undefined
  const conventions = ask('tsx', 'tests/plugins/conventions/report.ts')
  rmSync(ASKED, { recursive: true, force: true })
  return async () => {
    const { hasFailed, text } = await conventions
    const all = [hasFailed && `the conventions\n\n${text}`, await missing(project)].filter(Boolean)
    if (all.length) throw new Error(`${all.join('\n\n')}\n`)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function missing(project: TestProject): Promise<string> {
  if (!project.vitest.state.getTestModules().every((module) => module.ok())) return ''
  const { AFTER_A_RUN, ROOT } = await import('./run')
  const said = Object.entries({ asked: await import('./asked'), ...AFTER_A_RUN }).map(
    async ([name, { guide, problems }]) => {
      const left = await problems(ROOT)
      return left.length ? `${name}: ${left.length} to fix, ${guide} says why\n  - ${left.join('\n  - ')}` : ''
    },
  )
  return (await Promise.all(said)).filter(Boolean).join('\n\n')
}

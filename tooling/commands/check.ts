import { load } from '../check/steps/load'
import { icons } from '../check/steps/icons'
import { hasPassed, notePassed, stateOfFiles } from '../check/steps/passed'
import { tables } from '../check/steps/tables'
import { unused } from '../check/steps/unused'
import { chosen } from '../system/tools/chosen'
import { ask } from '../system/tools/programs'
import { start } from '../system/tools/start'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function check(asked: string[]): Promise<void> {
  const parts = {
    lint: () => complaintOf('eslint', '--max-warnings', '0', '.'),
    format: () => complaintOf('prettier', '--check', '--log-level', 'warn', '.'),
    types: () => complaintOf('tsc', '--noEmit'),
    unused,
    conventions: () => complaintOf('tsx', 'tests/plugins/conventions/report.ts'),
    icons,
    tables,
    load,
    pages: () => complaintOf('tsx', 'tooling/commands/draw.ts'),
  }
  const names = chosen(asked, parts)
  const state = stateOfFiles()
  if (!asked.length && hasPassed(state)) return console.log('fine    nothing changed since everything passed')
  const beside = names.filter((name) => name !== 'lint')
  const lanes = [names.filter((name) => name === 'lint'), beside]
  const problems = (await Promise.all(lanes.map((lane) => problemsOf(lane.map((name) => [name, parts[name]]))))).flat()
  if (!problems.length && !asked.length) notePassed(state)
  if (!problems.length) return
  const canBeFixed = problems.some((problem) => /^## (lint|format)\n/.test(problem))
  console.log(`\n${problems.join('\n\n')}${canBeFixed ? '\n\nnpm run tidy puts right what a fixer can.' : ''}`)
  process.exitCode = 1
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function problemsOf(lane: [name: string, find: () => Promise<string>][]): Promise<string[]> {
  const problems: string[] = []
  for (const [name, find] of lane) {
    const started = Date.now()
    const found = await find()
    console.log(`${found ? 'to fix' : 'fine  '}  ${name}, ${Math.round((Date.now() - started) / 1000)} s`)
    if (found) problems.push(`## ${name}\n${found}`)
  }
  return problems
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function complaintOf(program: string, ...args: string[]): Promise<string> {
  const { hasFailed, text } = await ask(program, ...args)
  return hasFailed ? text : ''
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
await start(check)

import path from 'node:path'
import { ROOT } from '../system/config/paths'
import { Fault } from '../system/tools/Fault'
import { changedFiles, readText, writeWhole } from '../system/tools/files'
import { ask } from '../system/tools/programs'
import { start } from '../system/tools/start'
import { filesToSeparate } from '../tidy/steps/filesToSeparate'
import { separated } from '../tidy/steps/separators'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function tidy(asked: string[]): Promise<void> {
  const files = asked.length ? asked.map((file) => path.relative(ROOT, path.resolve(file))) : changedFiles(ROOT)
  if (!files.length) return console.log('nothing has changed')
  for (const file of filesToSeparate(ROOT).filter((one) => isAmong(one, files))) {
    const next = separated(file, readText(file))
    if (next !== readText(file)) writeWhole(file, next)
  }
  const code = files.filter((file) => /\.(tsx?|mjs)$/.test(file) || !path.extname(file))
  const linted = code.length ? await ask('eslint', '--fix', '--no-warn-ignored', ...code) : null
  const formed = await ask('prettier', '--write', '--ignore-unknown', '--log-level', 'warn', ...files)
  const problems = [linted, formed].filter((answer) => answer?.hasFailed).map((answer) => answer?.text)
  if (problems.length) throw new Fault(problems.join('\n\n'), 'These are for you: what a fixer can do is done.')
  console.log(`${files.length} ${files.length === 1 ? 'file is' : 'files are'} tidy`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const isAmong = (file: string, asked: string[]): boolean =>
  asked.some((one) => one === '' || file === one || file.startsWith(`${one}/`))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
await start(tidy)

import { execFile } from 'node:child_process'
import { hasPassed, notePassed, stateOfFiles } from './passed.mjs'
import { ROOT } from './root.mjs'

const MB = 1024 * 1024

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function run(command, args) {
  const env = { ...process.env, npm_config_loglevel: 'error' }
  return new Promise((resolve) => {
    execFile('npx', [command, ...args], { cwd: ROOT, maxBuffer: 64 * MB, env }, (error, stdout, stderr) =>
      resolve({ failed: !!error, text: `${stdout}${stderr}`.trim() || (error?.message ?? ''), stdout }),
    )
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const whole = async (command, ...args) => {
  const { failed, text } = await run(command, args)
  return failed ? text : ''
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function unused() {
  const { stdout, text } = await run('knip', ['--config', 'tooling/knip.json', '--reporter', 'json', '--no-exit-code'])
  if (!stdout.trim().startsWith('{')) return text
  return JSON.parse(stdout)
    .issues.flatMap(({ file, ...kinds }) =>
      Object.entries(kinds).flatMap(([kind, found]) =>
        [found].flat(2).map(({ name, line }) => `${file}${line ? `:${line}` : ''} ${kind}: ${name}`),
      ),
    )
    .join('\n')
}

// ESLint takes longer than all the others together, so they run beside it.
const LANES = [
  { 'ESLint (npm run lint -- --fix)': () => whole('eslint', '--max-warnings', '0', '.') },
  {
    'Format (npm run format)': () => whole('prettier', '--check', '--log-level', 'warn', '.'),
    Types: () => whole('tsc', '--noEmit'),
    'Used by nobody': unused,
    Conventions: () => whole('tsx', 'tests/plugins/conventions/report.ts'),
  },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function check(steps) {
  const problems = []
  for (const [name, find] of Object.entries(steps)) {
    const started = Date.now()
    const found = await find()
    const seconds = ((Date.now() - started) / 1000).toFixed(0)
    console.log(`${found ? 'to fix' : 'fine  '}  ${name}, ${seconds} s`)
    if (found) problems.push(`## ${name}\n${found}`)
  }
  return problems
}

const state = stateOfFiles()
if (hasPassed(state)) console.log('fine    nothing changed since everything passed')
else {
  const problems = (await Promise.all(LANES.map(check))).flat()
  if (!problems.length) notePassed(state)
  else {
    console.log(`\n${problems.join('\n\n')}`)
    process.exitCode = 1
  }
}

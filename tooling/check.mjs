import { spawnSync } from 'node:child_process'
import { ROOT } from './root.mjs'

const MB = 1024 * 1024

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function run(command, args) {
  const env = { ...process.env, npm_config_loglevel: 'error' }
  const result = spawnSync('npx', [command, ...args], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * MB, env })
  return { failed: result.status !== 0, text: `${result.stdout}${result.stderr}`.trim(), stdout: result.stdout }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const whole = (command, ...args) => {
  const { failed, text } = run(command, args)
  return failed ? text : ''
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function unused() {
  const { stdout, text } = run('knip', ['--config', 'tooling/knip.json', '--reporter', 'json', '--no-exit-code'])
  if (!stdout.trim().startsWith('{')) return text
  return JSON.parse(stdout)
    .issues.flatMap(({ file, ...kinds }) =>
      Object.entries(kinds).flatMap(([kind, found]) =>
        [found].flat(2).map(({ name, line }) => `${file}${line ? `:${line}` : ''} ${kind}: ${name}`),
      ),
    )
    .join('\n')
}

const STEPS = {
  'Format (npm run format)': () => whole('prettier', '--check', '--log-level', 'warn', '.'),
  'ESLint (npm run lint -- --fix)': () => whole('eslint', '.'),
  Types: () => whole('tsc', '--noEmit'),
  'Used by nobody': unused,
  Conventions: () => whole('tsx', 'tests/plugins/conventions/report.ts'),
}

const problems = []
for (const [name, find] of Object.entries(STEPS)) {
  const started = Date.now()
  const found = find()
  const seconds = ((Date.now() - started) / 1000).toFixed(0)
  console.log(`${found ? 'to fix' : 'fine  '}  ${name}, ${seconds} s`)
  if (found) problems.push(`## ${name}\n${found}`)
}
if (problems.length) {
  console.log(`\n${problems.join('\n\n')}`)
  process.exitCode = 1
}

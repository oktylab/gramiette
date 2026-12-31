import path from 'node:path'
import { z } from 'zod'
import { exists, imports, list, read } from './tree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const guide = 'docs/guides/tooling.md'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const rules = [
  'Folders: tooling/ holds folders only, and a part of it holds the kinds of folders this check names',
  'TypeScript: every file of tooling/ ends in .ts, only the hooks of git have no ending',
  'Commands: each file of tooling/commands/ is the script of its name in package.json, and no script runs another file',
  'Ends: nobody takes anything from a command',
  'Paths: a file of tooling/ that code names is there',
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const SCRIPT = { 'package.json': '{ "scripts": { "serve": "tsx tooling/commands/serve.ts" } }\n' }

const COMMAND = { 'tooling/commands/serve.ts': '' }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const broken: Record<string, string>[] = [
  { ...SCRIPT, ...COMMAND, 'tooling/icons.ts': '' },
  { ...SCRIPT, ...COMMAND, 'tooling/build/steps/icons.mjs': '' },
  { ...SCRIPT, ...COMMAND, 'tooling/commands/icons.ts': '' },
  {
    ...SCRIPT,
    ...COMMAND,
    'tooling/build/steps/seed.ts': "import { serve } from '../../commands/serve'\n",
  },
  { ...SCRIPT, ...COMMAND, 'tooling/build/steps/seed.ts': "const next = 'tooling/build/steps/gone.ts'\n" },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const KINDS = ['steps', 'readers', 'packers', 'rules', 'scopes', 'tools', 'config', 'schemas']

const Package = z.object({ scripts: z.record(z.string(), z.string()) })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  const files = list(root, 'tooling/**/*').filter((file) => path.extname(file) || file.startsWith('tooling/hooks/'))
  const { scripts } = Package.parse(JSON.parse(read(root, 'package.json')))
  return [
    ...files.flatMap(strayIn),
    ...commandFaults(files, scripts),
    ...files.filter((file) => file.endsWith('.ts')).flatMap((file) => importedCommands(root, file)),
    ...missingPaths(root, scripts),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function strayIn(file: string): string[] {
  const parts = file.split('/')
  const [, part = '', kind = ''] = parts
  if (part === 'hooks') return parts.length === 3 && !path.extname(file) ? [] : [`${file}: only git's hooks, by name`]
  if (!file.endsWith('.ts')) return [`${file}: write it in TypeScript, so that its types are checked`]
  if (parts.length === 2) return [`${file}: tooling/ holds folders only: put it into the part it belongs to`]
  if (part === 'commands' || part === 'settings')
    return parts.length === 3 ? [] : [`${file}: tooling/${part}/ holds files only`]
  const isKnown = parts.length === 4 && KINDS.includes(kind)
  return isKnown ? [] : [`${file}: its place is tooling/${part}/<${KINDS.join(' | ')}>/<name>.ts`]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function commandFaults(files: string[], scripts: Record<string, string>): string[] {
  const commands = files.filter((file) => file.startsWith('tooling/commands/'))
  const wanted = new Map(commands.map((file) => [path.basename(file, '.ts'), `tsx ${file}`]))
  return [
    ...[...wanted]
      .filter(([name, script]) => scripts[name] !== script)
      .map(([name, script]) => `package.json: the script ${name} is "${script}"`),
    ...Object.entries(scripts)
      .filter(([name, script]) => /\btooling\/.*\.\w+$/.test(script) && !isSetting(script) && !wanted.has(name))
      .map(([name]) => `package.json: ${name} runs a file that is no command: give it one in tooling/commands/`),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const isSetting = (script: string): boolean => script.includes(' --config tooling/settings/')

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const importedCommands = (root: string, file: string): string[] =>
  imports(root, file)
    .filter(({ to }) => to.startsWith('tooling/commands/'))
    .map(({ line }) => `${file}:${line}: a command is only started: move what both need into a step`)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function missingPaths(root: string, scripts: Record<string, string>): string[] {
  const code = list(root, 'tooling/**/*.ts', 'tests/plugins/*.ts', 'mobile/scripts/*.sh', 'eslint.config.mjs')
  const texts = [...code.map((file) => [file, read(root, file)]), ['package.json', Object.values(scripts).join('\n')]]
  return texts.flatMap(([file = '', text = '']) =>
    [...text.matchAll(/\btooling\/[\w./-]+\.\w+\b/g)]
      .filter(([place]) => !exists(root, place))
      .map(([place]) => `${file}: names ${place}, which is not there`),
  )
}

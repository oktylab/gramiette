import { ask } from '../../system/tools/programs'
import { UnusedReport } from '../schemas/unusedReport'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function unused(): Promise<string> {
  const settings = ['--config', 'tooling/settings/knip.config.ts']
  const { out, text } = await ask('knip', ...settings, '--reporter', 'json', '--no-exit-code')
  if (!out.trim().startsWith('{')) return text
  return UnusedReport.parse(JSON.parse(out))
    .issues.flatMap(({ file, ...kinds }) =>
      Object.entries(kinds).flatMap(([kind, found]) =>
        [found].flat(2).map(({ name, line }) => `${file}${line ? `:${line}` : ''} ${kind}: ${name}`),
      ),
    )
    .join('\n')
}

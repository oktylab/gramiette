import { readdirSync } from 'node:fs'
import { z } from 'zod'
import { PATHS } from '../../system/config/paths'
import { inRoot, readText } from '../../system/tools/files'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function tables(): Promise<string> {
  const kit = await import('drizzle-kit/api')
  const stepsBetween: (before: unknown, now: unknown) => Promise<string[]> = kit.generateMigration
  const describe: (tables: Record<string, unknown>) => unknown = kit.generateDrizzleJson
  const meta = `${PATHS.migrations}/meta`
  const last = readdirSync(inRoot(meta))
    .filter((file) => file.endsWith('_snapshot.json'))
    .sort()
    .at(-1)
  const before: unknown = JSON.parse(readText(`${meta}/${last}`))
  const statements = await stepsBetween(before, describe(await models()))
  if (!statements.length) return ''
  return [`The tables say what no migration does: npm run migration`, ...statements].join('\n')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function models(): Promise<Record<string, unknown>> {
  const all: Record<string, unknown> = {}
  for (const file of readdirSync(inRoot(PATHS.tables)))
    Object.assign(all, z.record(z.string(), z.unknown()).parse({ ...(await import(inRoot(PATHS.tables, file))) }))
  return all
}

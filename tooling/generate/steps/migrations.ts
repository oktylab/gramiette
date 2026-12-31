import { createHash } from 'node:crypto'
import { globSync } from 'node:fs'
import path from 'node:path'
import { z } from 'zod'
import { PATHS } from '../../system/config/paths'
import { readText } from '../../system/tools/files'
import type { GeneratedFile } from './generated'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function migrationsFile(root: string): GeneratedFile {
  const journal = z.object({ entries: z.array(z.object({ tag: z.string(), when: z.number() })) })
  const { entries } = journal.parse(JSON.parse(readText(`${PATHS.migrations}/meta/_journal.json`, root)))
  const migrations = entries.map(({ tag, when }) => {
    const sql = readText(`${PATHS.migrations}/${tag}.sql`, root)
    return `  { tag: ${JSON.stringify(tag)}, when: ${when}, sql: ${JSON.stringify(sql)} },`
  })
  const lines = [
    '/'.repeat(120),
    '/'.repeat(120),
    'export const MIGRATIONS: { tag: string; when: number; sql: string }[] = [',
    ...migrations,
    ']',
    '',
  ]
  return { file: 'src/backend/database/postgres/migrations.gen.ts', content: lines.join('\n') }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function migrationRecord(root: string): GeneratedFile {
  const recorded = z.record(z.string(), z.string()).parse(JSON.parse(readText(PATHS.migrationRecord, root)))
  for (const name of globSync('*.sql', { cwd: path.join(root, PATHS.migrations) }).sort()) {
    recorded[name] ??= createHash('sha256')
      .update(readText(`${PATHS.migrations}/${name}`, root))
      .digest('hex')
  }
  return { file: PATHS.migrationRecord, content: `${JSON.stringify(recorded, null, 2)}\n` }
}

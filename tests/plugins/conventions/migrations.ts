import { createHash } from 'node:crypto'
import { z } from 'zod'
import { list, read } from './tree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const guide = 'docs/guides/backend.md'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const rules = [
  'Kept: a migration that was published stays as it was',
  'Order: a migration is dated after the one before it, and not in the future',
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const FOLDER = 'src/backend/database/migrations'

const KEPT = 'tests/plugins/conventions/migrations.json'

const Recorded = z.record(z.string(), z.string())

const Journal = z.object({ entries: z.array(z.object({ tag: z.string(), when: z.number() })) })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const broken: Record<string, string>[] = [
  {
    [KEPT]: '{ "0000_tables.sql": "the hash of another text" }\n',
    [`${FOLDER}/0000_tables.sql`]: '',
    [`${FOLDER}/meta/_journal.json`]: '{ "entries": [] }\n',
  },
  {
    [KEPT]: '{}\n',
    [`${FOLDER}/meta/_journal.json`]: '{ "entries": [{ "tag": "0000_tables", "when": 9e15 }] }\n',
  },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  const recorded = new Map(Object.entries(Recorded.parse(JSON.parse(read(root, KEPT)))))
  const files = list(root, `${FOLDER}/*.sql`)
  const names = files.map((file) => file.slice(FOLDER.length + 1))
  const hashOf = (name: string): string =>
    createHash('sha256')
      .update(read(root, `${FOLDER}/${name}`))
      .digest('hex')
  const changed = names.filter((name) => recorded.has(name) && recorded.get(name) !== hashOf(name))
  const unknown = names.filter((name) => !recorded.has(name))
  const gone = [...recorded.keys()].filter((name) => !names.includes(name))
  return [
    ...changed.map(
      (name) => `${FOLDER}/${name}: phones have run it as it was; put the old text back and write a new migration`,
    ),
    ...unknown.map((name) => `${FOLDER}/${name}: not in ${KEPT}; run \`npm run migration\``),
    ...gone.map((name) => `${FOLDER}/${name}: phones have run it; put it back`),
    ...skipped(root),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function skipped(root: string): string[] {
  const { entries } = Journal.parse(JSON.parse(read(root, `${FOLDER}/meta/_journal.json`)))
  return entries
    .filter(({ when }, i) => when > Date.now() || when < (entries[i - 1]?.when ?? 0))
    .map(({ tag }) => `${FOLDER}/${tag}.sql: dated in the future or before the one it follows, so phones would skip it`)
}

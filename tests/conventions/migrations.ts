import { createHash } from 'node:crypto'
import { z } from 'zod'
import { list, read } from './tree'

const FOLDER = 'src/models/migrations'
const Recorded = z.record(z.string(), z.string())

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A migration is never changed, renamed or deleted: phones have run it, and its text is what they remember it by.
// `npm run db:generate` writes the SHA-256 of a new one into migrations.json.
export function problems(root: string): string[] {
  const recorded = new Map(Object.entries(Recorded.parse(JSON.parse(read(root, 'tests/conventions/migrations.json')))))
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
    ...unknown.map(
      (name) => `${FOLDER}/${name}: not in tests/conventions/migrations.json; run \`npm run db:generate\``,
    ),
    ...gone.map((name) => `${FOLDER}/${name}: phones have run it; put it back`),
  ]
}

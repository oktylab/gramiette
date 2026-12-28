import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { z } from 'zod'

const Journal = z.object({ entries: z.array(z.object({ /** ms */ when: z.number() })) })

// Drizzle skips, without a word, a migration that is older than the last one a phone has run.
it('dates every migration after the one before, and none in the future', () => {
  const { entries } = Journal.parse(JSON.parse(readFileSync('src/models/migrations/meta/_journal.json', 'utf8')))
  const times = entries.map(({ when }) => when)
  expect(times.length).toBeGreaterThan(0)
  expect(times).toEqual([...times].sort((a, b) => a - b))
  expect(Math.max(...times)).toBeLessThanOrEqual(Date.now())
})

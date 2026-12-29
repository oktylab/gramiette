import { fileOf, TODAYS_TABLES } from './database'
import { OF_1_0_0 } from './olderPhone'

// Vitest calls this once before the first test, so that no two workers make the same database.
export default async function setup(): Promise<void> {
  for (const template of [TODAYS_TABLES, OF_1_0_0]) await fileOf(template)
}

import { fileOf, TODAYS_TABLES } from './database'
import { OF_1_0_0 } from './olderPhone'

export default async function setup(): Promise<void> {
  for (const template of [TODAYS_TABLES, OF_1_0_0]) await fileOf(template)
}

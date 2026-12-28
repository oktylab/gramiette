import { diaryEntries, type Entry } from '@/contracts/diaryEntries'
import { ask } from '@/page/api/ask'

// The way back from adding.
export async function removeEntries(entries: readonly Entry[]): Promise<void> {
  await Promise.all(entries.map(({ id }) => ask(diaryEntries.remove, { params: { id } })))
}

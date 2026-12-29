import { type CopyInput, diaryEntries, type Entry } from '@/contracts/diaryEntries'
import { ask } from '@/page/api/ask'

export async function copyAll(copies: CopyInput[]): Promise<Entry[]> {
  const added: Entry[] = []
  for (const body of copies) added.push(...(await ask(diaryEntries.copy, { body })).entries)
  return added
}

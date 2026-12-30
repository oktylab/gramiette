import { fileJob } from '@/page/native/files/FileJob'
import type { FoundItem } from './FoundItem'

// One after the other, so the app stays in use, and it goes on when the sheet is closed. Answers the way back of all of them.
export function addItems(items: FoundItem[]): Promise<() => Promise<void>> {
  return fileJob.run('import', async () => {
    const back: (() => Promise<unknown>)[] = []
    for (const [i, item] of items.entries()) {
      const undo = await item.add()
      if (undo) back.push(undo)
      fileJob.packed((i + 1) / items.length)
    }
    return async () => {
      for (const undo of back) await undo()
    }
  })
}

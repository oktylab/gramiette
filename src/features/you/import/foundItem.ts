import type { ActivityLine } from '@/contracts/activities'
import { fileJob } from '@/page/native/files/FileJob'

export interface FoundItem {
  id: string
  is: 'new' | 'here' | 'empty'
  looks: Pick<ActivityLine, 'kind' | 'startedAt' | 'seconds' | 'distanceM' | 'outline' | 'fromApp'>
  add: () => Promise<(() => Promise<unknown>) | null>
}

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

export const newIn = (items: FoundItem[]): Set<string> =>
  new Set(items.filter(({ is }) => is === 'new').map(({ id }) => id))

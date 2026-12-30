import type { T } from '@/i18n'
import { toast, undoAction } from '@/page/app/toasts'
import { errorText } from '@/page/format/errorText'
import { invalidate } from './invalidate'
import type { Change } from './useChange'

export async function makeChange<Answer>(change: Change<Answer>, t: T): Promise<boolean> {
  const { changed, work, done, about, icon, undo } = change
  try {
    const answer = await work()
    invalidate(changed)
    const takeBack = (): void => {
      if (undo) void makeChange({ changed, work: () => undo(answer) }, t)
    }
    if (done) toast(done, { about, icon, action: undo && undoAction(t, takeBack) })
    return true
  } catch (error) {
    toast(errorText(error, t), { bad: true })
    return false
  }
}

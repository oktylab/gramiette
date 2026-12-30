import { activities, type GoingActivity } from '@/contracts/activities'
import { ask } from '@/page/api/ask'
import { useChange } from '@/page/api/useChange'
import { useApp } from '@/page/app/useApp'
import { recorder } from '@/page/recording/Recorder'

// Nothing of it is kept. The recorder holds on to its places until the next one starts, so Undo brings all of it back, still
// paused.
export function useDiscard(item: GoingActivity): () => void {
  const { t } = useApp()
  const change = useChange()
  return () =>
    void change({
      changed: activities,
      work: async () => {
        await ask(activities.remove, { params: { id: item.id } })
        await recorder.stop()
      },
      done: t('act.discarded'),
      icon: 'trash',
      undo: () => ask(activities.putBackGoing, { body: item }),
    })
}

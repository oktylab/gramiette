import { targets } from '@/contracts/targets'
import type { MacroTargets } from '@/domain/targets'
import { ask } from '@/page/api/ask'
import { useChange } from '@/page/api/useChange'
import { useSave } from '@/page/api/useSave'
import { useApp } from '@/page/app/useApp'

interface SaveTargets {
  saving: boolean
  save: (dayTargets: MacroTargets, from: string) => Promise<void>
}

// Taking back is offered only where one step does it: the targets of today, over others.
export function useSaveTargets(before: MacroTargets, today: string): SaveTargets {
  const { t } = useApp()
  const change = useChange()
  const { saving, save } = useSave()

  // from a past day on means up to today too: the later targets in between make way
  const put = (dayTargets: MacroTargets, from: string): Promise<unknown> =>
    ask(targets.save, {
      body: { effectiveFrom: from, targets: dayTargets, replaceUntil: from < today ? today : undefined },
    })

  return {
    saving,
    save: (dayTargets, from) =>
      save(async () => {
        await change({
          changed: targets,
          work: () => put(dayTargets, from),
          done: t('you.targets.changed'),
          undo: from === today && before.energy !== undefined ? () => put(before, today) : undefined,
        })
      }),
  }
}

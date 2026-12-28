import { type Intake, type IntakeInput, intakes } from '@/contracts/intakes'
import type { StackItem } from '@/contracts/stack'
import { useFeltChange } from '@/features/supplements/useFeltChange'
import { ask } from '@/page/api/ask'
import { useApp } from '@/page/app/useApp'
import { haptic } from '@/page/native/haptics'
import { nextDose } from './nextDose'
import { sameDose } from './sameDose'

interface Dose {
  supplementId: string
  name: string
  /** its line in the list of the person, when it is there */
  item: StackItem | null
  date: string
  servings: number
}

export interface IntakeActions {
  take: (dose: Dose) => Promise<boolean>
  /** once more on that day */
  repeat: (intake: Intake, date: string, stack: StackItem[]) => Promise<boolean>
  remove: (intake: Intake) => Promise<boolean>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useIntakeActions(): IntakeActions {
  const { t } = useApp()
  const change = useFeltChange()

  function log(body: IntakeInput, about: string): Promise<boolean> {
    haptic()
    return change({
      changed: intakes,
      work: () => ask(intakes.save, { body }),
      done: t('supplements.taken'),
      about,
      undo: ({ intake }) => ask(intakes.remove, { params: { id: intake.id } }),
    })
  }

  return {
    take: ({ item, name, ...dose }) => log({ ...dose, scheduledTime: nextDose(item) }, name),
    repeat: async (intake, date, stack) => {
      const body = sameDose(intake, date, stack, new Date().toISOString())
      return body !== null && log(body, intake.snapshot.name)
    },
    remove: (intake) => {
      const again = asInput(intake)
      return change({
        changed: intakes,
        work: () => ask(intakes.remove, { params: { id: intake.id } }),
        done: t('common.deleted'),
        about: intake.snapshot.name,
        icon: 'trash',
        undo: again && (() => ask(intakes.save, { body: again })),
      })
    },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Undefined when the product was deleted: nothing can be logged of it again.
function asInput(intake: Intake): IntakeInput | undefined {
  const { supplementId, servings, date, takenAt, scheduledTime, countsTowardTotals } = intake
  return supplementId ? { supplementId, servings, date, takenAt, scheduledTime, countsTowardTotals } : undefined
}

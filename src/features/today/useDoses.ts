import { type Intake, intakes } from '@/contracts/intakes'
import { ask } from '@/page/api/ask'
import { useChange } from '@/page/api/useChange'
import { useApp } from '@/page/app/useApp'
import { type Dose, intakeOf } from './dosesByTime'

interface Doses {
  take: (doses: Dose[]) => Promise<boolean>
  untake: (dose: Dose) => Promise<boolean>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useDoses(date: string): Doses {
  const { t } = useApp()
  const change = useChange()
  return {
    take: (doses) =>
      change({
        changed: intakes,
        work: () => takeAll(doses, date),
        // one dose has its tick, and a second tap takes it back
        done: doses.length > 1 ? t('today.taken', { n: doses.length }) : undefined,
        icon: 'pill',
        undo: (taken) => Promise.all(taken.map(remove)),
      }),
    untake: (dose) => change({ changed: intakes, work: () => removeDose(dose, date) }),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function takeAll(doses: Dose[], date: string): Promise<Intake[]> {
  const taken: Intake[] = []
  const before = await takenOn(date)
  for (const dose of doses) {
    if (intakeOf(dose, before)) continue
    const { item, servings, time } = dose
    const body = { supplementId: item.supplementId, servings, date, scheduledTime: time }
    taken.push((await ask(intakes.save, { body })).intake)
  }
  return taken
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What the day holds now, and not what the screen last heard: the dose may have been taken by the tap before.
async function takenOn(date: string): Promise<Intake[]> {
  return (await ask(intakes.list, { query: { from: date, to: date } })).items
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function removeDose(dose: Dose, date: string): Promise<void> {
  const intake = intakeOf(dose, await takenOn(date))
  if (intake) await remove(intake)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function remove({ id }: Intake): Promise<void> {
  await ask(intakes.remove, { params: { id } })
}

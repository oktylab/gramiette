import { type ReactElement, useState } from 'react'
import type { Targets } from '@/contracts/targets'
import { Fold, FormFoot, Section } from '@/components/ui'
import type { MacroTargets } from '@/domain/targets'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { MainTargets } from './MainTargets'
import { MealShares } from './MealShares'
import { SplitRow } from './SplitRow'
import { MORE_TARGETS, type TargetField } from './targetFields'
import { TargetRow } from './TargetRow'
import { TrainingDays } from './TrainingDays'
import { useSaveTargets } from './useSaveTargets'
import { ValidFrom } from './ValidFrom'

// Nothing changes until the button, but for what stands under it as a switch of its own.
export function TargetsForm({ base, history }: { base: MacroTargets; history: Targets[] }): ReactElement {
  const { t } = useApp()
  const [today] = useState(() => localISO())
  const [draft, setDraft] = useState(base)
  const [from, setFrom] = useState(today)
  const { saving, save } = useSaveTargets(base, today)
  const isChanged = JSON.stringify(draft) !== JSON.stringify(base) || from !== today
  const set = (field: TargetField, value: number | undefined): void => setDraft({ ...draft, [field]: value })

  return (
    <>
      <MainTargets draft={draft} onField={set} onChange={setDraft} />
      <Section>
        <SplitRow draft={draft} onSplit={(macros) => setDraft({ ...draft, ...macros })} />
        <TrainingDays energy={base.energy} />
        <MealShares energy={base.energy} />
      </Section>
      <div id="more" className="mb-7">
        <Fold title={t('you.targets.more')} value={MORE_TARGETS.filter((field) => draft[field] !== undefined).length}>
          {MORE_TARGETS.map((field) => (
            <TargetRow key={field} field={field} value={draft[field]} onChange={(value) => set(field, value)} />
          ))}
        </Fold>
      </div>
      <ValidFrom from={from} today={today} history={history} onChange={setFrom} />
      {isChanged && (
        <FormFoot>
          <button type="button" className="btn primary" disabled={saving} onClick={() => void save(draft, from)}>
            {t('you.save')}
          </button>
        </FormFoot>
      )}
    </>
  )
}

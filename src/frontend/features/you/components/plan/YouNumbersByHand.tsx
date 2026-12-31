import { useMutation } from '@tanstack/react-query'
import { type ReactElement, useState } from 'react'
import { UiFormFoot, UiSection, UiButton } from '@/frontend/components/ui'
import { type MacroTargets } from '@/shared/schemas/energy/targets'
import { YouMissingFacts } from '@/frontend/features/you/components/settings/YouMissingFacts'
import { useApp } from '@/frontend/hooks/app/useApp'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { YOU_PLAN_TARGETS } from '@/frontend/features/you/config/youPlan'
import { YouTargetRow } from './YouTargetRow'
import { energyMutations } from '@/frontend/queries/energyMutations'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { noticeUndo } from '@/frontend/services/notices/noticeUndo'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouNumbersByHandProps {
  base: MacroTargets
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouNumbersByHand({ base }: YouNumbersByHandProps): ReactElement {
  const { t } = useApp()
  const [draft, setDraft] = useState(base)
  const date = clockCalendar.localISO()
  const { mutate: putBack } = useMutation(energyMutations.saveTargets())
  const { mutate: save, isPending } = useMutation({
    ...energyMutations.saveTargets(),
    onSuccess: () => {
      const hadNumbers = base.energy !== undefined
      const action = hadNumbers ? noticeUndo(t, () => putBack({ date, targets: base })) : undefined
      noticeToasts.show(t('you.plan.changed'), { action })
    },
  })
  return (
    <>
      <YouMissingFacts />
      <UiSection title={t('you.plan.numbers')}>
        {[...YOU_PLAN_TARGETS.main, ...YOU_PLAN_TARGETS.more].map((field) => (
          <YouTargetRow
            key={field}
            field={field}
            value={draft[field]}
            onChange={(value) => setDraft({ ...draft, [field]: value })}
          />
        ))}
      </UiSection>
      {JSON.stringify(draft) !== JSON.stringify(base) && (
        <UiFormFoot>
          <UiButton look="primary" isOff={isPending} onClick={() => save({ date, targets: draft })}>
            {t('common.save')}
          </UiButton>
        </UiFormFoot>
      )}
    </>
  )
}

import type { ReactElement } from 'react'
import { useBodyEnergy } from '@/frontend/hooks/body/useBodyEnergy'
import { UiSection, UiButton } from '@/frontend/components/ui'
import { ENERGY } from '@/shared/config/settings/energy'
import { YouMissingFacts } from '@/frontend/features/you/components/settings/YouMissingFacts'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { noticeUndo } from '@/frontend/services/notices/noticeUndo'
import { useApp } from '@/frontend/hooks/app/useApp'
import { targetBody } from '@/shared/calculations/energy/targetBody'
import { YouMathsSum } from '@/frontend/features/you/components/maths/YouMathsSum'
import { YouMathsRow } from '@/frontend/features/you/components/maths/YouMathsRow'
import { energyChange } from '@/frontend/features/you/utils/maths/youEnergySettings'
import { useProfileChange } from '@/frontend/hooks/useProfileChange'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouHowPageProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouHowPage(_props: YouHowPageProps): ReactElement {
  const { t, user } = useApp()
  const state = useBodyEnergy()
  const { mutate: save } = useProfileChange()
  const changed = ENERGY.changed(energyConfig(user.settings.energyModel))
  const body = state.ready ? targetBody(user, state) : null

  function reset(): void {
    save(energyChange(user, ENERGY.defaults))
    noticeToasts.show(t('you.set.resetDone'), { action: noticeUndo(t, () => save(energyChange(user, changed))) })
  }

  return (
    <>
      {state.ready && body ? <YouMathsSum state={state} body={body} /> : <YouMissingFacts />}
      <UiSection>
        <YouMathsRow id="checkInEvery" />
      </UiSection>
      {Object.keys(changed).length > 0 && (
        <UiButton look="dim" onClick={reset}>
          {t('you.set.reset')}
        </UiButton>
      )}
    </>
  )
}

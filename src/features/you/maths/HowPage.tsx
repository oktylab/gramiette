import type { ReactElement } from 'react'
import { isChanged } from '@/features/you/setting/registry'
import { Section, Skeleton } from '@/components/ui'
import { ENERGY } from '@/config/settings/energy'
import { SettingsPage } from '@/features/you/SettingsPage'
import { useEnergyToday } from '@/features/you/useEnergyToday'
import { toast, undoAction } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { targetBody } from '@/rules/energy/targetBody'
import { NoFacts } from '@/features/you/NoFacts'
import { HowSum } from './HowSum'
import { MathsRow } from './MathsRow'
import { useMathsSettings } from './useMathsSettings'

// The sum behind the plan. What may be changed in it stands with the step it changes.
export function HowPage(): ReactElement {
  const { t, user } = useApp()
  const { data } = useEnergyToday()
  const { values, change } = useMathsSettings()
  const body = data?.ready ? targetBody(user, data) : null

  function reset(): void {
    const before = ENERGY.changed(values)
    void change(ENERGY.defaults)
    toast(t('you.set.resetDone'), { action: undoAction(t, () => void change(before)) })
  }

  return (
    <SettingsPage id="how">
      {!data && <Skeleton height={330} gap={28} />}
      {data?.ready && body && <HowSum state={data} body={body} />}
      {data && !body && <NoFacts />}
      <Section>
        <MathsRow id="checkInEvery" />
      </Section>
      {ENERGY.keys.some((id) => isChanged(ENERGY, values, id)) && (
        <button type="button" className="btn plain dim" onClick={reset}>
          {t('you.set.reset')}
        </button>
      )}
    </SettingsPage>
  )
}

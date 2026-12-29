import type { ReactElement } from 'react'
import { isChanged } from '@/components/settings/registry'
import { Section } from '@/components/ui'
import { ENERGY } from '@/config/settings/energy'
import { SettingsPage } from '@/features/you/SettingsPage'
import { toast, undoAction } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { MathsRow } from './MathsRow'
import { MATHS, MATHS_GROUPS } from './mathsSettings'
import { useMathsSettings } from './useMathsSettings'

// The few choices behind the sum, all on one page.
export function MathsPage(): ReactElement {
  const { t } = useApp()
  const { values, change } = useMathsSettings()

  function reset(): void {
    const before = ENERGY.changed(values)
    void change(ENERGY.defaults)
    toast(t('you.set.resetDone'), { action: undoAction(t, () => void change(before)) })
  }

  return (
    <SettingsPage id="maths">
      {MATHS_GROUPS.map((group) => (
        <Section key={group} title={t(`you.maths.${group}`)}>
          {MATHS[group].map((id) => (
            <MathsRow key={id} id={id} />
          ))}
        </Section>
      ))}
      {ENERGY.keys.some((id) => isChanged(ENERGY, values, id)) && (
        <button type="button" className="btn plain dim" onClick={reset}>
          {t('you.set.reset')}
        </button>
      )}
    </SettingsPage>
  )
}

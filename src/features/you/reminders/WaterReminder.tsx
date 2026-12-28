import type { ReactElement } from 'react'
import { Item } from '@/components/settings/Item'
import { SwitchRow } from '@/components/settings/SwitchRow'
import { SelectRow } from '@/components/ui'
import type { UserSettings } from '@/config/settings/app'
import { useTargetsToday } from '@/features/you/useTargetsToday'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/usePrefs'
import { SpanRows } from './SpanRows'
import type { ToggleReminder } from './usePhoneReminders'

const EVERY_MIN = [30, 60, 90, 120, 180, 240, 300, 360]

export function WaterReminder({ toggle }: { toggle: ToggleReminder }): ReactElement {
  const { t, fmt, user } = useApp()
  const save = usePrefs()
  const { data: targets } = useTargetsToday()
  const water = user.settings.waterReminders
  const set = (change: Partial<UserSettings['waterReminders']>): void =>
    void save({ settings: { waterReminders: { ...water, ...change } } })
  const everyText = (minutes: number): string => (minutes < 60 ? `${minutes} min` : `${fmt.num(minutes / 60, 1)} h`)

  // the reminder compares with the goal: without one it would never come
  function turn(enabled: boolean): void {
    if (enabled && targets && !targets.base?.water) toast(t('you.remind.needGoal.error'), { bad: true })
    else toggle(enabled, { waterReminders: { ...water, enabled } })
  }

  return (
    <>
      <SwitchRow id="water" title={t('you.remind.water')} checked={water.enabled} onChange={turn} />
      {water.enabled && (
        <>
          <SpanRows name={t('you.remind.water')} span={water} onChange={set} />
          <Item>
            <SelectRow
              title={<span className="text-label-2">{t('you.remind.every')}</span>}
              sheetTitle={t('you.remind.every')}
              value={water.everyMin}
              options={EVERY_MIN.map((value) => ({ value, label: everyText(value) }))}
              onChange={(everyMin) => set({ everyMin })}
            />
          </Item>
        </>
      )}
    </>
  )
}

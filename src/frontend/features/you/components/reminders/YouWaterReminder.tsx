import type { ReactElement } from 'react'
import { UiRow, UiSelectRow, UiSwitchRow, UiTimePill, UiRowBox } from '@/frontend/components/ui'
import type { UserSettings } from '@/shared/config/settings/app'
import { useYouTargetsToday } from '@/frontend/features/you/hooks/useYouTargetsToday'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { YouToggleReminder } from '@/frontend/features/you/hooks/useYouPhoneReminders'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'
import { useProfileChange } from '@/frontend/hooks/useProfileChange'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouWaterReminderProps {
  toggle: YouToggleReminder
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouWaterReminder({ toggle }: YouWaterReminderProps): ReactElement {
  const { t, fmt, user } = useApp()
  const { mutate: save } = useProfileChange()
  const { base } = useYouTargetsToday()
  const water = user.settings.waterReminders
  const set = (change: Partial<UserSettings['waterReminders']>): void =>
    save({ settings: { waterReminders: { ...water, ...change } } })
  const everyText = (minutes: number): string => (minutes < 60 ? `${minutes} min` : `${fmt.num(minutes / 60, 1)} h`)

  function turn(enabled: boolean): void {
    if (enabled && !base?.water) noticeToasts.show(t('you.remind.needGoal.error'), { bad: true })
    else toggle(enabled, { waterReminders: { ...water, enabled } })
  }

  return (
    <>
      <UiSwitchRow id="water" title={t('you.remind.water')} isOn={water.enabled} onChange={turn} />
      {water.enabled && (
        <>
          {(['from', 'to'] as const).map((end) => (
            <UiRowBox key={end}>
              <UiRow look="field" title={<span className="text-label-2">{t(`you.remind.${end}`)}</span>}>
                <UiTimePill
                  value={water[end]}
                  label={`${t('you.remind.water')}, ${t(`you.remind.${end}`)}`}
                  onChange={(time) => set({ [end]: time })}
                />
              </UiRow>
            </UiRowBox>
          ))}
          <UiRowBox>
            <UiSelectRow
              title={<span className="text-label-2">{t('you.remind.every')}</span>}
              sheetTitle={t('you.remind.every')}
              none={String(water.everyMin)}
              options={uiChoices(
                [30, 60, 90, 120, 180, 240, 300, 360].map((value) => ({ value, label: everyText(value) })),
                water.everyMin,
                (everyMin) => set({ everyMin }),
              )}
            />
          </UiRowBox>
        </>
      )}
    </>
  )
}

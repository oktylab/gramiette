import type { ReactElement } from 'react'
import { UiSelectRow, UiSwitchRow, UiRowBox } from '@/frontend/components/ui'
import type { ProfileInput } from '@/shared/schemas/profile/profile'
import type { YouSetting } from '@/frontend/features/you/schemas/youSettings'
import { settingText, stored } from '@/frontend/features/you/utils/settings/youInUnits'
import { useApp } from '@/frontend/hooks/app/useApp'
import { YouNumberRow } from './YouNumberRow'
import { YouTypedRow } from './YouTypedRow'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'
import { useProfileChange } from '@/frontend/hooks/useProfileChange'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouSettingRowProps {
  setting: YouSetting
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouSettingRow({ setting }: YouSettingRowProps): ReactElement {
  const app = useApp()
  const { mutate: save } = useProfileChange()
  const { id, title } = setting
  const keep = (change: ProfileInput | null | undefined): void => {
    if (change) save(change)
  }
  if (setting.kind === 'switch') {
    const { isOn, saves } = setting
    return <UiSwitchRow id={id} title={title} isOn={isOn} onChange={(turned) => keep(saves(turned))} />
  }

  return (
    <UiRowBox id={id}>
      {setting.kind === 'choice' && (
        <UiSelectRow
          title={title}
          about={setting.about}
          none={setting.none}
          options={uiChoices(setting.options, setting.value, (picked) =>
            keep(setting.options.find(({ value }) => value === picked)?.saves),
          )}
        />
      )}
      {setting.kind === 'number' && (
        <YouNumberRow
          title={title}
          text={settingText(setting, app)}
          about={setting.about}
          spec={setting.spec}
          value={setting.value}
          automatic={setting.automatic}
          onChange={(draft) => {
            const value = draft === null ? null : stored(setting.spec, draft * (setting.spec.show ?? 1))
            if (value !== setting.value) keep(setting.saves(value))
          }}
        />
      )}
      {(setting.kind === 'text' || setting.kind === 'figure') && <YouTypedRow setting={setting} onChange={keep} />}
    </UiRowBox>
  )
}

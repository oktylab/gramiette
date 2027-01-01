import type { ReactElement } from 'react'
import { UiSection, UiSelectRow, UiSwitchRow, UiRowBox } from '@/frontend/components/ui'
import { LOOK_TEXT_SIZE } from '@/frontend/config/look/look'
import { YouColourStrip } from '@/frontend/features/you/components/settings/YouColourStrip'
import { YouSettingRows } from '@/frontend/features/you/components/settings/YouSettingRows'
import { lookSettings } from '@/frontend/features/you/utils/settings/youSettings'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useAppStoredValue } from '@/frontend/hooks/app/useAppStoredValue'
import { changeDisplay } from '@/frontend/services/look/lookDisplay'
import { followsSystemText, textScaleFor } from '@/frontend/services/look/lookTextSize'
import { storageValues } from '@/frontend/services/storage/StorageValues'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouLookPageProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouLookPage(_props: YouLookPageProps): ReactElement {
  const app = useApp()
  const { t } = app
  const { text, motion } = useAppStoredValue(storageValues.display)
  const usual = followsSystemText() ? 'phone' : 'default'
  const { order, apple } = LOOK_TEXT_SIZE
  return (
    <>
      <YouColourStrip />
      <UiSection>
        <YouSettingRows settings={lookSettings(app)} />
        <UiRowBox id="text">
          <UiSelectRow
            title={t('you.text')}
            options={uiChoices(
              order.map((value) => ({
                value,
                label: t(`you.text.${value === 'default' ? usual : value}`),
                px: apple.usualPx * textScaleFor(value),
              })),
              text,
              (chosen) => changeDisplay({ text: chosen }),
            )}
          />
        </UiRowBox>
        <UiSwitchRow
          id="motion"
          title={t('you.motion')}
          isOn={motion === 'less'}
          onChange={(isLess) => changeDisplay({ motion: isLess ? 'less' : 'system' })}
        />
      </UiSection>
    </>
  )
}

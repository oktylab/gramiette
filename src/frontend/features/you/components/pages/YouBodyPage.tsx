import { type ReactElement, useState } from 'react'
import { BodyWeighSheet } from '@/frontend/components/body/BodyWeighSheet'
import { useBodyEnergy } from '@/frontend/hooks/body/useBodyEnergy'
import { UiRow, UiSection, UiRowBox } from '@/frontend/components/ui'
import { BodyMeasureSheet } from '@/frontend/components/body/BodyMeasureSheet'
import { useApp } from '@/frontend/hooks/app/useApp'
import { YouEverydayRow } from '@/frontend/features/you/components/body/YouEverydayRow'
import { YouSettingRows } from '@/frontend/features/you/components/settings/YouSettingRows'
import { activitySettings, bodySettings, personNow } from '@/frontend/features/you/utils/settings/youBodySettings'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouBodyPageProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouBodyPage(_props: YouBodyPageProps): ReactElement {
  const app = useApp()
  const { t, fmt, user } = app
  const state = useBodyEnergy()
  const [open, setOpen] = useState<'weight' | 'bodyFat' | null>(null)
  const close = (): void => setOpen(null)
  const body = state.ready ? state.body : null
  const person = state.ready ? personNow(user, state) : null
  const scaleKg = body?.scaleKg ?? null
  const fat = body && `${body.fat.source === 'measured' ? '' : '~'}${fmt.num(body.fat.pct, 0)} %`
  return (
    <>
      <UiSection>
        <YouSettingRows settings={bodySettings(app)} />
        <UiRowBox id="weight">
          <UiRow
            title={t('you.weight')}
            value={scaleKg ? fmt.weight(scaleKg) : t('you.none')}
            hasChevron
            onClick={() => setOpen('weight')}
          />
        </UiRowBox>
        <UiRowBox id="bodyFat">
          <UiRow title={t('you.bodyFat')} value={fat ?? t('you.none')} hasChevron onClick={() => setOpen('bodyFat')} />
        </UiRowBox>
      </UiSection>
      <UiSection>
        <YouEverydayRow person={person} />
        <YouSettingRows settings={activitySettings(app, person)} />
      </UiSection>
      {open === 'weight' && <BodyWeighSheet lastKg={scaleKg} onClose={close} />}
      {open === 'bodyFat' && <BodyMeasureSheet start="bodyFat" onClose={close} />}
    </>
  )
}

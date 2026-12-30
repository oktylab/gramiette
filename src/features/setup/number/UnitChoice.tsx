import type { ReactElement } from 'react'
import { Segmented } from '@/components/ui'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { useApp } from '@/page/app/useApp'

export function UnitChoice(): ReactElement {
  const { t, user } = useApp()
  const changePrefs = usePrefs()
  return (
    <div className="su-units">
      <Segmented
        label={t('setup.units')}
        value={user.unitSystem}
        onChange={(unitSystem) => void changePrefs({ unitSystem })}
        options={[
          { value: 'metric', label: t('setup.units.metric') },
          { value: 'imperial', label: t('setup.units.imperial') },
        ]}
      />
    </div>
  )
}

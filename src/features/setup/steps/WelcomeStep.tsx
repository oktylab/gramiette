import type { ReactElement } from 'react'
import { Mark } from '@/components/shell/Mark'
import { Segmented } from '@/components/ui'
import { APP } from '@/config/app'
import type { FoodIcon } from '@/domain/foodIcons'
import { LOCALES } from '@/i18n'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { useApp } from '@/page/app/useApp'

const MARK_PX = 92

const FOODS: FoodIcon[] = ['avocado', 'berry', 'croissant', 'fish', 'carrot', 'egg', 'cheese', 'grape']

export function WelcomeStep(): ReactElement {
  const { t, user } = useApp()
  const changePrefs = usePrefs()
  return (
    <div className="su-hi">
      <div className="su-table" aria-hidden="true">
        <span className="su-plate">
          <Mark size={MARK_PX} />
        </span>
        {FOODS.map((name, i) => (
          <img key={name} src={`/foods/${name}.svg`} alt="" style={{ '--i': i }} />
        ))}
      </div>
      <h1>{APP.name}</h1>
      <p>{t('setup.hi')}</p>
      <Segmented
        label={t('setup.language')}
        options={LOCALES.map(({ id, name }) => ({ value: id, label: name }))}
        value={LOCALES.find(({ id }) => id === user.locale)?.id ?? 'en'}
        onChange={(locale) => void changePrefs({ locale })}
      />
    </div>
  )
}

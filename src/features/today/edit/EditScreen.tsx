import type { ReactElement } from 'react'
import { Sheet, Switch } from '@/components/ui'
import { moved } from '@/config/cardLayout'
import { TODAY_FIXED, todayLayout, type TodayPart } from '@/config/todayLayout'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { CardRow } from './CardRow'
import { ExtraNutrients } from './ExtraNutrients'

// What Today shows and in which order, changed where the effect is seen.
export function EditScreen({ onClose }: { onClose: () => void }): ReactElement {
  const { t, user } = useApp()
  const save = usePrefs()
  const { today } = user.settings
  const { order, hidden, isDefault } = todayLayout(today)
  const store = (layout: typeof today): void => void save({ settings: { today: layout } })
  function toggle(id: TodayPart): void {
    store({ order, hidden: hidden.includes(id) ? hidden.filter((other) => other !== id) : [...hidden, id] })
  }
  const visibility = (id: TodayPart): ReactElement => (
    <Switch checked={!hidden.includes(id)} label={t(`today.edit.${id}`)} onChange={() => toggle(id)} />
  )
  const reset = (
    <button type="button" className="btn plain xs" onClick={() => store(null)}>
      {t('today.edit.reset')}
    </button>
  )
  return (
    <Sheet open onClose={onClose} title={t('today.menu.edit')} action={!isDefault && reset}>
      <div className="edit">
        {order.map((id, i) => (
          <CardRow
            key={id}
            name={t(`today.edit.${id}`)}
            isFirst={i === 0}
            isLast={i === order.length - 1}
            onMove={(step) => store({ order: moved(order, id, step), hidden })}
          >
            {!TODAY_FIXED.includes(id) && visibility(id)}
          </CardRow>
        ))}
        <div className="edit-r">
          <span className="min-w-0 flex-1">{t('today.edit.calories')}</span>
          {visibility('calories')}
        </div>
      </div>
      <ExtraNutrients />
    </Sheet>
  )
}

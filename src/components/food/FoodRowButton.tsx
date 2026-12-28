import type { ReactNode } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { useHold } from '@/page/gestures/useHold'
import { FoodPic } from './FoodPic'
import type { FoodRowProps } from './FoodRow'
import { LeastText } from './LeastText'

export function FoodRowButton({
  name,
  icon,
  pic = null,
  sub,
  note,
  kcal,
  least,
  about,
  onOpen,
  picked,
  onHold,
}: FoodRowProps): ReactNode {
  const { t, fmt } = useApp()
  const hold = useHold(onHold)
  const reason = note ?? (kcal === undefined ? t('library.noEnergy') : null)
  return (
    <button type="button" className="frow-b" onClick={onOpen} aria-pressed={picked} {...hold}>
      {picked !== undefined && (
        <span className={picked ? 'frow-pick on' : 'frow-pick'} aria-hidden="true">
          {picked && <Icon name="check" />}
        </span>
      )}
      <FoodPic key={pic} src={pic} icon={icon} />
      <span className="lrow-m">
        <span className="lrow-t clamp">{name}</span>
        {sub && <span className="lrow-s frow-s">{sub}</span>}
        {reason && <span className="lrow-s">{reason}</span>}
      </span>
      <span className="frow-v num">
        {about && kcal !== undefined && <i>~</i>}
        {kcal === undefined ? <i>?</i> : <LeastText text={fmt.energyNum(kcal)} isLeast={least} />}
      </span>
    </button>
  )
}

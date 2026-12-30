import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'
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
}: FoodRowProps): ReactElement {
  const { t, fmt } = useApp()
  const reason = note ?? (kcal === undefined ? t('library.noEnergy') : null)
  const inner = (
    <>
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
    </>
  )
  if (!onOpen) return <div className="frow-b">{inner}</div>
  return (
    <button type="button" className="frow-b" onClick={onOpen}>
      {inner}
    </button>
  )
}

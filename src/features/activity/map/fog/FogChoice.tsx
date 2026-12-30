import { type ReactElement, useState } from 'react'
import { FineRow } from '@/features/activity/map/fine/FineRow'
import { useApp } from '@/page/app/useApp'
import { FOG_STYLES, mapChoices } from '@/page/map/choices'
import { useStoredValue } from '@/page/storage/useStoredValue'
import { useMapTheme } from '@/features/activity/map/style/useMapTheme'

// Each fog as a small picture of itself, by day or by night as the map is, and how much of it there is.
export function FogChoice(): ReactElement {
  const { t } = useApp()
  const { fog, ink } = useStoredValue(mapChoices)
  const theme = useMapTheme(ink)
  const [isHeld, setHeld] = useState(false)
  return (
    <>
      <div className="fogs" role="radiogroup" aria-label={t('act.map.fog')}>
        {FOG_STYLES.map((style) => (
          <button
            key={style}
            type="button"
            role="radio"
            aria-checked={style === fog}
            onClick={() => mapChoices.change({ fog: style })}
          >
            <img src={`/fog/${style}-${theme}.webp`} alt="" />
            {t(`act.map.fog.${style}`)}
          </button>
        ))}
      </div>
      <div className="fog-much">
        <FineRow
          of="fogMuch"
          theme={theme}
          isHeld={isHeld}
          onHold={() => setHeld(true)}
          onRest={() => setHeld(false)}
        />
      </div>
    </>
  )
}

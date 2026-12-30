import type { KeyboardEvent, ReactElement } from 'react'
import { Counter, Icon, Ruler } from '@/components/ui'
import { type FineAmount, type FineKey, MAP_FINE } from '@/config/mapFine'
import { clamp } from '@/domain/numbers'
import type { MapTheme } from '@/features/activity/map/style/mapStyle'
import { useApp } from '@/page/app/useApp'
import { fineMap } from '@/page/map/fineMap'
import { useStoredValue } from '@/page/storage/useStoredValue'
import { KEYS, QUARTER } from './FineSheet.const'
import { fineText } from './fineText'
import { hueBand, hueNow } from './hueBand'

interface FineRowProps {
  /** which amount */
  of: FineKey
  theme: MapTheme
  isHeld: boolean
  /** a finger moves it */
  onHold: () => void
  /** it let go, and the ruler came to rest */
  onRest: () => void
}

// One amount: its name, its ruler and its value. Once it is changed, a tap on the value puts it back.
export function FineRow({ of: key, theme, isHeld, onHold, onRest }: FineRowProps): ReactElement {
  const { t, fmt } = useApp()
  const fine = useStoredValue(fineMap)
  const about: FineAmount = MAP_FINE[key]
  const { min, max, step, first, unit } = about
  const [value, title] = [fine[key], t(`act.map.fine.${key}`)]
  const say = fineText(about, value, fmt, t)
  const change = (next: number): void => fineMap.change({ [key]: next })
  const isChanged = value !== first
  const hue = hueNow(key, theme, fine)
  function onKey(event: KeyboardEvent): void {
    const way = KEYS[event.key]
    if (!way) return
    event.preventDefault()
    change(Number(clamp(value + way * step, min, max).toFixed(3)))
  }
  return (
    <div className={isHeld ? 'fine-row is-held' : 'fine-row'}>
      <span>{title}</span>
      <div
        role="slider"
        tabIndex={0}
        aria-label={title}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={say}
        onKeyDown={onKey}
      >
        <Ruler
          value={value}
          min={min}
          max={max}
          step={step}
          ten={unit === 'compass' ? QUARTER : undefined}
          usual={first}
          band={hueBand(key, theme, fine)}
          show={() => ''}
          onRest={onRest}
          onChange={(next) => {
            onHold()
            change(next)
          }}
        />
      </div>
      <button
        type="button"
        disabled={!isChanged}
        aria-label={isChanged ? `${title}, ${t('act.map.fine.back')}` : `${title}, ${say}`}
        onClick={() => change(first)}
      >
        {isChanged && <Icon name="undo" />}
        {/* the value of a hue is a colour, and no number */}
        {hue ? (
          <i style={{ background: hue }} />
        ) : (
          <output className="num">
            <Counter text={say} value={value} />
          </output>
        )}
      </button>
    </div>
  )
}

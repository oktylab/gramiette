import type { ReactElement } from 'react'
import { Menu } from '@/components/ui'
import type { MapTheme } from '@/features/activity/map/style/mapStyle'
import { useApp } from '@/page/app/useApp'
import { LINE_SHOWS, type LineShows, mapChoices } from '@/page/map/choices'
import { tunedInk } from '@/features/activity/map/way/ink/tunedInk'
import { fineMap } from '@/page/map/fineMap'
import { useStoredValue } from '@/page/storage/useStoredValue'
import { LINE_ICONS } from './LineChooser.const'
import { levelInks } from './levelInks'

interface LineChooserProps {
  shows: LineShows
  theme: MapTheme
  /** what the faintest and the fullest ink stand for */
  scale: { low: string; high: string } | null
}

// What the line tells beside where it goes: a button like the others of the map, and beside it the scale while there is one.
export function LineChooser({ shows, theme, scale }: LineChooserProps): ReactElement {
  const { t } = useApp()
  const fine = useStoredValue(fineMap)
  return (
    <div className="act-line">
      <Menu
        className="iconbtn"
        icon={LINE_ICONS[shows]}
        label={t('act.line')}
        items={LINE_SHOWS.map((line) => ({
          label: t(`act.line.${line}`),
          icon: LINE_ICONS[line],
          checked: line === shows,
          onClick: () => mapChoices.change({ line }),
        }))}
      />
      {scale && (
        <p className="act-scale num">
          {scale.low}
          <span aria-hidden="true">
            {levelInks(tunedInk(theme, fine)).map(({ color, width }) => (
              <i key={color} style={{ background: color, height: `${7 * width}px` }} />
            ))}
          </span>
          {scale.high}
        </p>
      )}
    </div>
  )
}

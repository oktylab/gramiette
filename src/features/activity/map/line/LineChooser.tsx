import type { ReactElement } from 'react'
import { Menu } from '@/components/ui'
import type { MapTheme } from '@/features/activity/map/style/mapStyle'
import { useApp } from '@/page/app/useApp'
import { LINE_SHOWS, type LineShows, mapChoices } from '@/page/map/choices'
import { LINE_ICONS } from './LineChooser.const'
import { LineScale, type Scale } from './LineScale'

interface LineChooserProps {
  shows: LineShows
  theme: MapTheme
  scale: Scale | null
  /** once the way is over, its card is where that is chosen, and only the scale stays here */
  canChoose: boolean
}

// What the line tells beside where it goes: a button like the others of the map, and beside it the scale while there is one.
export function LineChooser({ shows, theme, scale, canChoose }: LineChooserProps): ReactElement {
  const { t } = useApp()
  return (
    <div className="act-line">
      {canChoose && (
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
      )}
      {scale && <LineScale theme={theme} scale={scale} />}
    </div>
  )
}

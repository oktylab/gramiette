import type { ReactElement } from 'react'
import { Menu } from '@/components/ui'
import type { MapTheme } from '@/config/map'
import { useApp } from '@/page/app/useApp'
import { LINE_SHOWS, type LineShows, mapChoices } from '@/page/atlas/choices'
import { LineScale, type Scale } from './LineScale'

const LINE_ICONS: Record<LineShows, string> = { plain: 'route', speed: 'bolt', height: 'chartLine' }

interface LineChooserProps {
  shows: LineShows
  theme: MapTheme
  scale: Scale | null
  canChoose: boolean
}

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

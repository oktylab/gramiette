import { ActivityLineScale } from './ActivityLineScale'
import { ACTIVITY_MAP_BUTTONS } from '@/frontend/features/activity/config/activityMap'
import type { ActivityScale } from '@/frontend/features/activity/utils/graph/activityLineLevels'
import type { ReactElement } from 'react'
import { UiMenu } from '@/frontend/components/ui'
import type { MapTheme } from '@/frontend/config/map/map'
import { useApp } from '@/frontend/hooks/app/useApp'
import { MAP_LINE_SHOWS, type MapLineShows } from '@/frontend/config/map/mapChoices'
import { storageValues } from '@/frontend/services/storage/StorageValues'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityLineChooserProps {
  shows: MapLineShows
  theme: MapTheme
  scale: ActivityScale | null
  canChoose: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityLineChooser({ shows, theme, scale, canChoose }: ActivityLineChooserProps): ReactElement {
  const { t } = useApp()
  return (
    <div className="flex items-center gap-10 transition-[opacity,visibility] duration-med finetuning:invisible finetuning:opacity-0">
      {canChoose && (
        <UiMenu
          look="float"
          icon={ACTIVITY_MAP_BUTTONS.line[shows]}
          label={t('activity.line')}
          items={MAP_LINE_SHOWS.map((line) => ({
            label: t(`activity.line.${line}`),
            icon: ACTIVITY_MAP_BUTTONS.line[line],
            checked: line === shows,
            onClick: () => storageValues.map.change({ line }),
          }))}
        />
      )}
      {scale && <ActivityLineScale theme={theme} scale={scale} />}
    </div>
  )
}

import { type ReactElement, useState } from 'react'
import { UiRow, UiChoice, UiSheet, UiSwitchRow, UiPanel } from '@/frontend/components/ui'
import type { MapFine } from '@/frontend/config/map/mapFine'
import { activitySayHeight } from '@/frontend/features/activity/services/activitySayHeight'
import { useApp } from '@/frontend/hooks/app/useApp'
import { storageValues } from '@/frontend/services/storage/StorageValues'
import { MAP_INKS } from '@/frontend/config/map/mapChoices'
import { useAppStoredValue } from '@/frontend/hooks/app/useAppStoredValue'
import { isAnyTuned } from '@/frontend/features/activity/utils/view/activityFineRows'
import { ActivityFineSheet } from './ActivityFineSheet'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityMapSheetProps {
  isOpen: boolean
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityMapSheet({ isOpen, onClose }: ActivityMapSheetProps): ReactElement {
  const { t } = useApp()
  const choices = useAppStoredValue(storageValues.map)
  const [isTuning, setIsTuning] = useState(false)
  const fine = useAppStoredValue(storageValues.fineMap)
  const [before, setBefore] = useState<MapFine | null>(null)
  function putBack(): void {
    setBefore(before ? null : fine)
    storageValues.fineMap.change(before ?? storageValues.fineMap.atStart())
  }
  function close(): void {
    setBefore(null)
    setIsTuning(false)
    onClose()
  }
  if (isOpen && isTuning) return <ActivityFineSheet onBack={() => setIsTuning(false)} onClose={close} />
  return (
    <UiSheet isOpen={isOpen} onClose={close} title={t('activity.map')} isBeside>
      <div ref={activitySayHeight} className="grid gap-16" data-tunes="">
        <UiPanel>
          {(
            [
              ['is3d', 'activity.map.3d'],
              ['hasHouses', 'activity.map.houses'],
              ['hasNames', 'activity.map.names'],
              ['hasRaw', 'activity.map.raw'],
            ] as const
          ).map(([key, title]) => (
            <UiSwitchRow
              key={key}
              title={t(title)}
              isOn={choices[key]}
              onChange={(next) => storageValues.map.change({ [key]: next })}
            />
          ))}
        </UiPanel>
        <UiChoice
          label={t('activity.map.ink')}
          options={uiChoices(
            MAP_INKS.map((value) => ({ value, label: t(`activity.map.ink.${value}`) })),
            choices.ink,
            (next) => storageValues.map.change({ ink: next }),
          )}
        />
        <UiPanel>
          <UiRow
            icon="sliders"
            title={t('activity.map.fine')}
            hasChevron
            onClick={() => {
              setBefore(null)
              setIsTuning(true)
            }}
          />
          {(before ?? isAnyTuned(fine)) && (
            <UiRow
              icon={before ? 'repeat' : 'undo'}
              title={t(before ? 'common.undo' : 'activity.map.fine.reset')}
              onClick={putBack}
            />
          )}
        </UiPanel>
      </div>
    </UiSheet>
  )
}

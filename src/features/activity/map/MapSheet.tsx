import { type ReactElement, useState } from 'react'
import { SwitchRow } from '@/components/settings/SwitchRow'
import { Row, Segmented, Sheet } from '@/components/ui'
import type { MapFine } from '@/config/mapFine'
import { useApp } from '@/page/app/useApp'
import { MAP_INKS, mapChoices } from '@/page/map/choices'
import { fineMap } from '@/page/map/fineMap'
import { useStoredValue } from '@/page/storage/useStoredValue'
import { isAnyTuned } from './fine/fineShown'
import { FineSheet } from './fine/FineSheet'
import { FogChoice } from './fog/FogChoice'
import { sayHeight } from './fine/sayHeight'

interface MapSheetProps {
  open: boolean
  onClose: () => void
}

// The map over it changes with each tap, and can be moved and turned all the while.
export function MapSheet({ open, onClose }: MapSheetProps): ReactElement {
  const { t } = useApp()
  const { is3d, hasNames, hasHouses, isFoggy, ink } = useStoredValue(mapChoices)
  const [isTuning, setTuning] = useState(false)
  const fine = useStoredValue(fineMap)
  // as it was tuned before all of it was put back
  const [before, setBefore] = useState<MapFine | null>(null)
  function putBack(): void {
    setBefore(before ? null : fine)
    fineMap.change({ ...(before ?? fineMap.atStart()), fogMuch: fine.fogMuch })
  }
  function close(): void {
    setBefore(null)
    setTuning(false)
    onClose()
  }
  if (open && isTuning) return <FineSheet onBack={() => setTuning(false)} onClose={close} />
  return (
    <Sheet open={open} onClose={close} title={t('act.map')} isBeside>
      <div ref={sayHeight} className="act-tune grid gap-4">
        <div className="sect-b">
          <SwitchRow
            title={t('act.map.fog')}
            checked={isFoggy}
            onChange={(next) => mapChoices.change({ isFoggy: next })}
          />
          {isFoggy && <FogChoice />}
          <SwitchRow title={t('act.map.3d')} checked={is3d} onChange={(next) => mapChoices.change({ is3d: next })} />
          <SwitchRow
            title={t('act.map.houses')}
            checked={hasHouses}
            onChange={(next) => mapChoices.change({ hasHouses: next })}
          />
          <SwitchRow
            title={t('act.map.names')}
            checked={hasNames}
            onChange={(next) => mapChoices.change({ hasNames: next })}
          />
        </div>
        <Segmented
          label={t('act.map.ink')}
          value={ink}
          options={MAP_INKS.map((value) => ({ value, label: t(`act.map.ink.${value}`) }))}
          onChange={(next) => mapChoices.change({ ink: next })}
        />
        <div className="sect-b">
          <Row
            icon="sliders"
            title={t('act.map.fine')}
            chevron
            onClick={() => {
              setBefore(null)
              setTuning(true)
            }}
          />
          {(before ?? isAnyTuned(fine)) && (
            <Row
              icon={before ? 'repeat' : 'undo'}
              title={t(before ? 'common.undo' : 'act.map.fine.reset')}
              onClick={putBack}
            />
          )}
        </div>
      </div>
    </Sheet>
  )
}

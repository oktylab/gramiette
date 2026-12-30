import { type ReactElement, useState } from 'react'
import { Row, Segmented, Sheet, SwitchRow } from '@/components/ui'
import type { MapFine } from '@/config/mapFine'
import { sayHeight } from '@/features/activity/panel/sayHeight'
import { useApp } from '@/page/app/useApp'
import { fineMap, MAP_INKS, mapChoices } from '@/page/atlas/choices'
import { useStoredValue } from '@/page/storage/useStoredValue'
import { isAnyTuned } from './fineRows'
import { FineSheet } from './FineSheet'

interface MapSheetProps {
  open: boolean
  onClose: () => void
}

export function MapSheet({ open, onClose }: MapSheetProps): ReactElement {
  const { t } = useApp()
  const { is3d, hasNames, hasHouses, hasRaw, ink } = useStoredValue(mapChoices)
  const [isTuning, setTuning] = useState(false)
  const fine = useStoredValue(fineMap)
  const [before, setBefore] = useState<MapFine | null>(null)
  function putBack(): void {
    setBefore(before ? null : fine)
    fineMap.change(before ?? fineMap.atStart())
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
          <SwitchRow
            title={t('act.map.raw')}
            checked={hasRaw}
            onChange={(next) => mapChoices.change({ hasRaw: next })}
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

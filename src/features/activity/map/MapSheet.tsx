import type { ReactElement } from 'react'
import { SwitchRow } from '@/components/settings/SwitchRow'
import { Segmented, Sheet } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { MAP_INKS, mapChoices } from '@/page/map/choices'
import { useStoredValue } from '@/page/storage/useStoredValue'

interface MapSheetProps {
  open: boolean
  /** px that the panel under it covers */
  covered: number
  onClose: () => void
}

// The map over it changes with each tap, and can be moved and turned all the while.
export function MapSheet({ open, covered, onClose }: MapSheetProps): ReactElement {
  const { t } = useApp()
  const { is3d, hasNames, turns, ink } = useStoredValue(mapChoices)
  return (
    <Sheet open={open} onClose={onClose} title={t('act.map')} isBeside>
      <div className="act-choices grid gap-4" style={{ '--covered': `${covered}px` }}>
        <div className="sect-b">
          <SwitchRow title={t('act.map.3d')} checked={is3d} onChange={(next) => mapChoices.change({ is3d: next })} />
          <SwitchRow
            title={t('act.map.names')}
            checked={hasNames}
            onChange={(next) => mapChoices.change({ hasNames: next })}
          />
          <SwitchRow
            title={t('act.map.turns')}
            checked={turns}
            onChange={(next) => mapChoices.change({ turns: next })}
          />
        </div>
        <Segmented
          label={t('act.map.ink')}
          value={ink}
          options={MAP_INKS.map((value) => ({ value, label: t(`act.map.ink.${value}`) }))}
          onChange={(next) => mapChoices.change({ ink: next })}
        />
      </div>
    </Sheet>
  )
}

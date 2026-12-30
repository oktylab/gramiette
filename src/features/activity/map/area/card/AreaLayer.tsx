import type { ReactElement } from 'react'
import { Bar } from '@/components/ui'
import type { MapLayerId } from '@/config/offlineMap'
import { useApp } from '@/page/app/useApp'
import type { LayerProgress } from '@/page/map/offline/AreaLoad'
import { megabytes } from '@/page/map/offline/megabytes'

interface AreaLayerProps {
  layer: MapLayerId
  /** bytes, about; null until it is known */
  size: number | null
  progress: LayerProgress | null
}

// One layer of a place: its size, and how much of it is there.
export function AreaLayer({ layer, size, progress }: AreaLayerProps): ReactElement {
  const { t, fmt } = useApp()
  const name = t(`act.area.${layer}`)
  const share = progress?.share ?? 0
  return (
    <div className="act-layer">
      <span>{name}</span>
      <span className="act-quiet">{size !== null && t('act.area.about', { n: megabytes(fmt, size) })}</span>
      <Bar value={share} max={1} label={name} />
    </div>
  )
}

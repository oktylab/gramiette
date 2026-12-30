import type { ReactElement } from 'react'
import { Bar } from '@/components/ui'
import type { MapLayerId } from '@/config/offlineMap'
import { useApp } from '@/page/app/useApp'
import type { LayerProgress } from '@/page/atlas/offline/AreaLoad'
import { megabytes } from '@/page/format/megabytes'

interface AreaLayerProps {
  layer: MapLayerId
  size: number | null
  progress: LayerProgress | null
}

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

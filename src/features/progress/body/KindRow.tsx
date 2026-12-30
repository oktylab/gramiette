import type { ReactElement } from 'react'
import { Row } from '@/components/ui'
import type { MeasureKind } from '@/domain/body'
import { useApp } from '@/page/app/useApp'
import { changeText } from './changeText'
import type { Measurements } from './useMeasurements'

interface KindRowProps {
  kind: MeasureKind
  measured: Measurements
  onPick: () => void
}

export function KindRow({ kind, measured, onPick }: KindRowProps): ReactElement | null {
  const { t, fmt, user } = useApp()
  const last = measured.latest(kind)
  if (!last) return null
  return (
    <Row
      title={t(`progress.kind.${kind}`)}
      subtitle={changeText(measured.of(kind), measured, t, { fmt, locale: user.locale })}
      value={measured.text(kind, last.value)}
      chevron
      onClick={onPick}
    />
  )
}

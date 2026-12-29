import type { ReactElement } from 'react'
import { Row } from '@/components/ui'
import type { MeasureKind } from '@/domain/body'
import type { Measurements } from '@/features/progress/data/useMeasurements'
import { useApp } from '@/page/app/useApp'
import { changeText } from './changeText'

interface KindRowProps {
  kind: MeasureKind
  measured: Measurements
  onPick: () => void
  /** where nothing was measured yet */
  onMeasure: () => void
}

export function KindRow({ kind, measured, onPick, onMeasure }: KindRowProps): ReactElement {
  const { t, fmt, user } = useApp()
  const last = measured.latest(kind)
  const title = t(`progress.kind.${kind}`)
  if (!last) return <Row title={title} value={t('progress.kind.none')} onClick={onMeasure} />
  return (
    <Row
      title={title}
      subtitle={changeText(measured.of(kind), measured, t, { fmt, locale: user.locale })}
      value={measured.text(kind, last.value)}
      chevron
      onClick={onPick}
    />
  )
}

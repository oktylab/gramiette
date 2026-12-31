import { useMutation } from '@tanstack/react-query'
import { type ReactElement, useState } from 'react'
import { BodyPastDayPill } from '@/frontend/components/body/BodyPastDayPill'
import { UiFold, UiSheet, UiSheetFoot } from '@/frontend/components/ui'
import { MEASURE_KINDS, type MeasureKind } from '@/shared/enums/body'
import { useApp } from '@/frontend/hooks/app/useApp'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { BodyMeasureFields } from './BodyMeasureFields'
import { useBodyMeasurements } from '@/frontend/hooks/body/useBodyMeasurements'
import { bodyMutations } from '@/frontend/queries/bodyMutations'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface BodyMeasureSheetProps {
  start?: MeasureKind
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function BodyMeasureSheet({ start, onClose }: BodyMeasureSheetProps): ReactElement {
  const { t } = useApp()
  const measured = useBodyMeasurements()
  const { mutate: add, isPending } = useMutation({ ...bodyMutations.add(), onSuccess: onClose })
  const [date, setDate] = useState(clockCalendar.localISO())
  const [typed, setTyped] = useState<Partial<Record<MeasureKind, number | null>>>({})
  const used = MEASURE_KINDS.filter((kind) => measured.of(kind).length)
  const usual: readonly MeasureKind[] = used.length ? used : ['waist']
  const first = start ? [start] : usual
  const rest = start ? [] : MEASURE_KINDS.filter((kind) => !first.includes(kind))

  function log(): void {
    add(
      MEASURE_KINDS.flatMap((kind) => {
        const shown = typed[kind]
        return shown ? [{ date, kind, value: measured.toStored(kind, shown) }] : []
      }),
    )
  }

  const fields = {
    measured,
    typed,
    onChange: (kind: MeasureKind, value: number | null) => setTyped({ ...typed, [kind]: value }),
  }
  const isEmpty = !Object.values(typed).some(Boolean)
  return (
    <UiSheet
      isOpen
      onClose={onClose}
      title={t('progress.measure')}
      action={<BodyPastDayPill day={date} label={t('common.date')} onChange={setDate} />}
    >
      <BodyMeasureFields kinds={first} {...fields} />
      {rest.length > 0 && (
        <div className="mt-12">
          <UiFold title={t('progress.morePlaces')}>
            <div className="px-18 pb-8">
              <BodyMeasureFields kinds={rest} {...fields} />
            </div>
          </UiFold>
        </div>
      )}
      <UiSheetFoot label={t('common.save')} isOff={isEmpty || isPending} onGo={log} />
    </UiSheet>
  )
}

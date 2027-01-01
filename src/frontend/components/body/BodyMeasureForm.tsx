import { useMutation } from '@tanstack/react-query'
import { type ReactElement, useState } from 'react'
import { UiFold, UiSheetFoot } from '@/frontend/components/ui'
import { MEASURE_KINDS, type MeasureKind } from '@/shared/enums/body'
import { useApp } from '@/frontend/hooks/app/useApp'
import { BodyMeasureFields } from './BodyMeasureFields'
import { useBodyMeasurements } from '@/frontend/hooks/body/useBodyMeasurements'
import { bodyMutations } from '@/frontend/queries/bodyMutations'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface BodyMeasureFormProps {
  start: MeasureKind | undefined
  date: string
  onSaved: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function BodyMeasureForm({ start, date, onSaved }: BodyMeasureFormProps): ReactElement {
  const { t } = useApp()
  const measured = useBodyMeasurements()
  const { mutate: add, isPending } = useMutation({ ...bodyMutations.add(), onSuccess: onSaved })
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
    <>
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
    </>
  )
}

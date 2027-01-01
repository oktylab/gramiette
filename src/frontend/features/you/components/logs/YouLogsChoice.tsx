import { useMutation, useSuspenseQuery } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { UiButton, UiEmpty, UiSheetFoot } from '@/frontend/components/ui'
import { LOG_MINUTE_MS } from '@/frontend/config/log'
import { YouSpanScale } from '@/frontend/features/you/components/data/YouSpanScale'
import type { YouExportChoice, YouExportWanted } from '@/frontend/features/you/schemas/youExport'
import { logMomentAt, logPlaceOf, logSpanOf, logSpanWords } from '@/frontend/features/you/utils/data/youLogSpan'
import { exportSizeText } from '@/frontend/utils/export/exportSizeText'
import { spanPulled, sumOfSpan } from '@/frontend/features/you/utils/data/youSpan'
import { useApp } from '@/frontend/hooks/app/useApp'
import { logMutations } from '@/frontend/queries/logMutations'
import { logQueries } from '@/frontend/queries/logQueries'
import type { UiSpan } from '@/frontend/schemas/uiShapes'
import { noticeQuestions } from '@/frontend/services/notices/NoticeQuestions'
import { YouLogsMoment } from './YouLogsMoment'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouLogsChoiceProps {
  span: UiSpan | null
  onPick: (choice: YouExportChoice) => void
  onMake: (wanted: YouExportWanted) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouLogsChoice({ span: chosen, onPick, onMake }: YouLogsChoiceProps): ReactElement {
  const { t, fmt } = useApp()
  const { data: pieces } = useSuspenseQuery(logQueries.pieces())
  const { mutate: remove, isPending: isRemoving } = useMutation(logMutations.remove())
  if (!pieces.length) return <UiEmpty icon="list" title={t('you.export.none')} />

  const whole = logSpanOf(pieces)
  const span = chosen ?? whole
  const amounts = pieces.map(({ bytes }) => bytes)
  const places = { from: logPlaceOf(pieces, span.from), to: logPlaceOf(pieces, span.to) }
  const bytes = sumOfSpan(amounts, places)
  const isCut = !Number.isInteger(places.from) || !Number.isInteger(places.to)
  const size = `${isCut ? '~' : ''}${exportSizeText(bytes, t, fmt)}`
  const isWhole = places.from === 0 && places.to === pieces.length
  const isOff = isRemoving || !bytes

  const setEnd = (side: keyof UiSpan, moment: number): void =>
    onPick({ is: 'logs', span: spanPulled(span, side, moment, { ...whole, least: LOG_MINUTE_MS }) })

  async function askToRemove(): Promise<void> {
    const isSure = await noticeQuestions.ask({
      title: t('you.logs.delete', { size }),
      text: logSpanWords(span, t, fmt),
      action: t('common.delete'),
      cancel: t('common.cancel'),
      danger: true,
    })
    if (isSure) remove(span, { onSuccess: () => onPick({ is: 'logs', span: null }) })
  }

  return (
    <>
      <p className="mb-20 text-label-2">{t('you.logs.about')}</p>
      <div className="mb-8 flex flex-wrap justify-between gap-x-20 gap-y-8">
        {(['from', 'to'] as const).map((side) => (
          <YouLogsMoment
            key={side}
            label={t(`you.span.${side}`)}
            moment={span[side]}
            limits={whole}
            onChange={(moment) => setEnd(side, moment)}
          />
        ))}
      </div>
      <YouSpanScale
        amounts={pieces.map(({ written }) => written)}
        packed={pieces.map(({ packed }) => packed)}
        span={places}
        onPull={(side, place) => setEnd(side, logMomentAt(pieces, side, place))}
      />
      <p className="mt-12 text-center text-14 text-label-2 tabular-nums">
        {isWhole
          ? size
          : t('you.count', { n: size, of: exportSizeText(sumOfSpan(amounts, { from: 0, to: pieces.length }), t, fmt) })}
      </p>
      <UiSheetFoot label={t('you.export.button')} isOff={isOff} onGo={() => onMake({ is: 'logs', span })}>
        <UiButton isOff={isOff} onClick={() => void askToRemove()}>
          {t('common.delete')}
        </UiButton>
      </UiSheetFoot>
    </>
  )
}

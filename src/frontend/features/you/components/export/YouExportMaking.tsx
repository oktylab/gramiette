import type { ReactElement } from 'react'
import { YouWaiting } from '@/frontend/features/you/components/data/YouWaiting'
import type { YouExportWanted } from '@/frontend/features/you/schemas/youExport'
import { logSpanWords } from '@/frontend/features/you/utils/data/youLogSpan'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouExportMakingProps {
  wanted: YouExportWanted
  done: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouExportMaking({ wanted, done }: YouExportMakingProps): ReactElement {
  const { t, fmt } = useApp()
  const day = (date: string): string => fmt.date(date, { day: 'numeric', month: 'short', year: 'numeric' })

  function what(): string | undefined {
    if (wanted.is === 'everything') return undefined
    if (wanted.is === 'activities') return t('you.count', { n: fmt.num(done), of: fmt.num(wanted.picked.length) })
    if (wanted.is === 'logs') return logSpanWords(wanted.span, t, fmt)
    const { from, to } = wanted.days
    return from === to ? day(from) : t('progress.range.span', { from: day(from), to: day(to) })
  }
  return <YouWaiting says={t('you.export.running')} what={what()} />
}

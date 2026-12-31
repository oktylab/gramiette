import { useSuspenseQuery } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { UiCard } from '@/frontend/components/ui'
import type { TodayOpen } from '@/frontend/features/today/schemas/todayOpened'
import { diaryQueries } from '@/frontend/queries/diaryQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayNoteCardProps {
  date: string
  onOpen: TodayOpen
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayNoteCard({ date, onOpen }: TodayNoteCardProps): ReactElement | null {
  const { note } = useSuspenseQuery(diaryQueries.day(date)).data.day
  if (!note) return null
  return (
    <UiCard
      look="flush"
      as={
        <button
          type="button"
          className="block w-full text-start whitespace-pre-line text-label-2"
          onClick={() => onOpen({ is: 'day' })}
        />
      }
    >
      {note}
    </UiCard>
  )
}

import { useSuspenseQueries } from '@tanstack/react-query'
import { STORAGE_KEYS } from '@/frontend/config/storageKeys'
import type { ReactElement } from 'react'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useTodayBackupProblem } from '@/frontend/features/today/hooks/useTodayBackupProblem'
import { useAppStoredText } from '@/frontend/hooks/app/useAppStoredText'
import { todayNews } from '@/frontend/features/today/utils/todayNews'
import { TodayNewsLine } from './TodayNewsLine'
import { energyQueries } from '@/frontend/queries/energyQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayStatusLineProps {
  today: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayStatusLine({ today }: TodayStatusLineProps): ReactElement | null {
  const { t } = useApp()
  const backup = useTodayBackupProblem()
  const [{ data: state }, { data: plan }] = useSuspenseQueries({
    queries: [energyQueries.state(today), energyQueries.targets(today)],
  })
  const [closed, close] = useAppStoredText(STORAGE_KEYS.statusClosed)
  const isCheckInDue = state.ready && state.due
  const news = todayNews({ today, backup, isCheckInDue, hasTarget: !!plan.current }, t).find(({ id }) => id !== closed)
  return news ? <TodayNewsLine news={news} onClose={() => close(news.id)} /> : null
}

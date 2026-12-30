import type { ReactElement } from 'react'
import { activities } from '@/contracts/activities'
import { addDays } from '@/domain/days'
import { useData } from '@/page/api/useData'
import { localISO } from '@/page/format/days'
import { LiveView } from './LiveView'
import { ReadyPanel } from './ReadyPanel'

const DAYS_SHOWN = 729

export function NowView(): ReactElement {
  const today = localISO()
  const { item: going } = useData(activities.going, {})
  const { items } = useData(activities.list, { query: { from: addDays(today, -DAYS_SHOWN), to: addDays(today, 1) } })
  return going ? <LiveView key={going.id} item={going} /> : <ReadyPanel list={items} />
}

'use client'
import type { ReactElement } from 'react'
import type { ReadyEnergy } from '@/contracts/energy'
import { useApp } from '@/page/app/useApp'
import { checkinActions } from './checkinActions'
import { Decision } from './Decision'
import { LowDays } from './LowDays'
import { Pause } from './Pause'

// How the plan goes, and what the app asks about it.
export function CheckinAsk({ energy }: { energy: ReadyEnergy }): ReactElement {
  const { t } = useApp()
  const actions = checkinActions(t)
  return (
    <div className="mb-6 grid gap-6">
      <Decision energy={energy} actions={actions} />
      <LowDays days={energy.lowDays} onMark={actions.markDay} />
      <Pause energy={energy} onStart={actions.pause} />
    </div>
  )
}

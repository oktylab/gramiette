import type { ReactElement } from 'react'
import { useApp } from '@/frontend/hooks/app/useApp'
import { UiRow } from './UiRow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiRunningRowProps {
  title: string
  done: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiRunningRow({ title, done }: UiRunningRowProps): ReactElement {
  const { fmt } = useApp()
  const percent = Math.round(done * 100)
  return (
    <div role="progressbar" aria-label={title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
      <UiRow title={title} value={done > 0 && <span className="tabular-nums">{`${fmt.num(percent, 0)} %`}</span>}>
        <i
          className="absolute inset-x-bleed bottom-0 h-3 origin-left rounded-pill bg-accent transition-transform duration-slow ease-linear"
          style={{ transform: `scaleX(${done})` }}
        />
      </UiRow>
    </div>
  )
}

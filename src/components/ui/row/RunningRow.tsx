'use client'
import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'
import { Row } from './Row'

interface RunningRowProps {
  title: string
  /** 0 to 1 */
  done: number
}

// A row whose work is under way: how far it is, in a number and as a line that fills along its lower edge.
export function RunningRow({ title, done }: RunningRowProps): ReactElement {
  const { fmt } = useApp()
  const percent = Math.round(done * 100)
  return (
    <div role="progressbar" aria-label={title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
      <Row title={title} value={done > 0 && <span className="num">{`${fmt.num(percent, 0)} %`}</span>}>
        <i className="lrow-run" style={{ transform: `scaleX(${done})` }} />
      </Row>
    </div>
  )
}

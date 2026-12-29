import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'

interface SetRowsProps {
  now: number[]
  before: number[]
  say: (value: number) => string
}

// Each set or round beside the same one of the last time.
export function SetRows({ now, before, say }: SetRowsProps): ReactElement {
  const { t } = useApp()
  return (
    <div className="num">
      {Array.from({ length: Math.max(now.length, before.length) }, (_, i) => {
        const [is, was] = [now[i], before[i]]
        return (
          <div key={i} className="act-row">
            <span className="flex-1">{i + 1}</span>
            {was !== undefined && <span className="act-quiet">{t('act.lastTime', { what: say(was) })}</span>}
            <b>{is === undefined ? '–' : say(is)}</b>
          </div>
        )
      })}
    </div>
  )
}

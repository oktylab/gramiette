'use client'
import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'
import type { LiveFootProps } from './LiveFoot'

const WAY_OUT = {
  short: { why: 'act.nothing', label: 'act.discard' },
  failed: { why: 'act.failed', label: 'common.retry' },
} as const

// The end is quiet and beside the way on. What could not be saved says why right over them, and nothing of it is lost.
export function PausedFoot({ going, unsaved: begun }: Pick<LiveFootProps, 'going' | 'unsaved'>): ReactElement {
  const { t } = useApp()
  const { isFinishing, unsaved, resume, finish, discard } = going
  const out = unsaved && WAY_OUT[unsaved]
  const end = unsaved === 'short' ? discard : (): void => finish(begun?.())
  return (
    <>
      <p className="act-why" role="status">
        {out && t(out.why)}
      </p>
      <div className="act-duo">
        <button type="button" className="act-main soft" disabled={isFinishing} onClick={end}>
          {t(out ? out.label : 'act.finish')}
        </button>
        <button type="button" className="act-main" disabled={isFinishing} onClick={resume}>
          {t('act.resume')}
        </button>
      </div>
    </>
  )
}

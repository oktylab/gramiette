import type { ReactElement } from 'react'

const COLUMNS = [0.52, 0.7, 0.61, 0.83, 0.58, 0.74, 0.66, 0.9, 0.63, 0.77, 0.55, 0.71]

// The place of a chart before there is anything to draw: its shape, and nothing that reads as a number.
export function GhostChart({ kind }: { kind: 'line' | 'columns' }): ReactElement {
  if (kind === 'columns')
    return (
      <div className="ghost" aria-hidden="true">
        {COLUMNS.map((share, i) => (
          <i key={i} style={{ height: `${share * 100}%` }} />
        ))}
      </div>
    )
  return (
    <svg className="ghost" viewBox="0 0 320 96" preserveAspectRatio="none" aria-hidden="true">
      <path d="M2 20C50 24 74 44 124 46S214 62 246 68 296 76 318 77" />
    </svg>
  )
}

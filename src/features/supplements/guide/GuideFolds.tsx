'use client'
import type { ReactElement } from 'react'
import { Fold } from '@/components/ui'
import type { GuideEntry } from '@/contracts/supplementGuide'
import { GuideText } from './GuideText'

interface GuideFoldsProps {
  entries: GuideEntry[]
}

// The first is what the product is sold as and stands open; the rest of a blend is folded.
export function GuideFolds({ entries }: GuideFoldsProps): ReactElement {
  return (
    <div className="grid gap-[var(--gap)]">
      {entries.map((entry, i) => (
        <Fold key={entry.id} title={entry.name} open={i === 0}>
          <GuideText entry={entry} />
        </Fold>
      ))}
    </div>
  )
}

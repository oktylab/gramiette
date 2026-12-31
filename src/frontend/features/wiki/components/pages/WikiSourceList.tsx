import { type ReactElement, useState } from 'react'
import { UiSection } from '@/frontend/components/ui'
import { WikiSourceRow } from '@/frontend/components/wiki/WikiSourceRow'
import { WikiSourceSheet } from '@/frontend/components/wiki/WikiSourceSheet'
import { useWiki } from '@/frontend/hooks/useWiki'
import type { WikiRef } from '@/frontend/schemas/wiki'
import { findSources } from '@/frontend/features/wiki/utils/wikiFindPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface WikiSourceListProps {
  words: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function WikiSourceList({ words }: WikiSourceListProps): ReactElement {
  const [open, setOpen] = useState<WikiRef | null>(null)
  const found = findSources(useWiki().refs, words)
  return (
    <>
      {found.length > 0 && (
        <UiSection>
          {found.map(([key, source]) => (
            <WikiSourceRow key={key} source={source} onOpen={setOpen} />
          ))}
        </UiSection>
      )}
      <WikiSourceSheet source={open} onClose={() => setOpen(null)} />
    </>
  )
}

import { type ReactElement, useState } from 'react'
import { Section } from '@/components/ui'
import { SourceRow } from '@/components/wiki/SourceRow'
import { SourceSheet } from '@/components/wiki/SourceSheet'
import { useWiki } from '@/components/wiki/useWiki'
import type { WikiRef } from '@/components/wiki/wikiFile'
import { findSources } from './findPages'

export function SourceList({ words }: { words: string }): ReactElement {
  const [open, setOpen] = useState<WikiRef | null>(null)
  const found = findSources(useWiki().refs, words)
  return (
    <>
      {found.length > 0 && (
        <Section>
          {found.map(([key, source]) => (
            <SourceRow key={key} source={source} onOpen={setOpen} />
          ))}
        </Section>
      )}
      <SourceSheet source={open} onClose={() => setOpen(null)} />
    </>
  )
}

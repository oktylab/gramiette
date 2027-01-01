import { type ReactElement, useState } from 'react'
import { UiSection } from '@/frontend/components/ui'
import { WikiSourceRow } from '@/frontend/components/wiki/WikiSourceRow'
import { WikiSourceSheet } from '@/frontend/components/wiki/WikiSourceSheet'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useWiki } from '@/frontend/hooks/useWiki'
import type { WikiRef } from '@/frontend/schemas/wiki'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouStepPapersProps {
  papers: readonly string[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouStepPapers({ papers }: YouStepPapersProps): ReactElement | null {
  const { t } = useApp()
  const { refs } = useWiki()
  const [source, setSource] = useState<WikiRef | null>(null)
  const found = papers.flatMap((key) => refs[key] ?? [])
  if (!found.length) return null
  return (
    <>
      <UiSection title={t('you.how.papers')}>
        {found.map((paper) => (
          <WikiSourceRow key={paper.title} source={paper} onOpen={setSource} />
        ))}
      </UiSection>
      <WikiSourceSheet source={source} onClose={() => setSource(null)} />
    </>
  )
}

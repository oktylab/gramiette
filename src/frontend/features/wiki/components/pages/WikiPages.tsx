import type { ReactElement } from 'react'
import { UiEmpty, UiSection } from '@/frontend/components/ui'
import { useWiki } from '@/frontend/hooks/useWiki'
import { useApp } from '@/frontend/hooks/app/useApp'
import { findPages } from '@/frontend/features/wiki/utils/wikiFindPages'
import { WikiSubjects } from './WikiSubjects'
import { WikiPageRows } from './WikiPageRows'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface WikiPagesProps {
  words: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function WikiPages({ words }: WikiPagesProps): ReactElement {
  const { t } = useApp()
  const wiki = useWiki()
  const found = findPages(wiki.pages, words)
  if (!found) return <WikiSubjects wiki={wiki} />
  if (!found.length) return <UiEmpty icon="book" title={t('wiki.none')} />
  return (
    <UiSection>
      <WikiPageRows pages={found} />
    </UiSection>
  )
}

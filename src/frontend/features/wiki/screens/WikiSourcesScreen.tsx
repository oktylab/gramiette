'use client'
import { type ReactElement, useState } from 'react'
import { UiSearchField, UiWaiting } from '@/frontend/components/ui'
import { WikiSourceList } from '@/frontend/features/wiki/components/pages/WikiSourceList'
import { WikiFrame } from '@/frontend/features/wiki/components/pages/WikiFrame'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface WikiSourcesScreenProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function WikiSourcesScreen(_props: WikiSourcesScreenProps): ReactElement {
  const { t } = useApp()
  const [words, setWords] = useState('')
  return (
    <WikiFrame title={t('wiki.allSources')} back={{ label: t('wiki.title'), to: '/wiki' }}>
      <UiSearchField value={words} onChange={setWords} placeholder={t('common.search')} />
      <UiWaiting>
        <WikiSourceList words={words} />
      </UiWaiting>
    </WikiFrame>
  )
}

'use client'
import { type ReactElement, useState } from 'react'
import { UiSearchField, UiWaiting } from '@/frontend/components/ui'
import { WikiPages } from '@/frontend/features/wiki/components/pages/WikiPages'
import { WikiFrame } from '@/frontend/features/wiki/components/pages/WikiFrame'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface WikiScreenProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function WikiScreen(_props: WikiScreenProps): ReactElement {
  const { t } = useApp()
  const [words, setWords] = useState('')
  return (
    <WikiFrame title={t('wiki.title')} back={{ label: t('common.back'), to: '/you' }}>
      <UiSearchField value={words} onChange={setWords} placeholder={t('wiki.search')} />
      <UiWaiting>
        <WikiPages words={words} />
      </UiWaiting>
    </WikiFrame>
  )
}

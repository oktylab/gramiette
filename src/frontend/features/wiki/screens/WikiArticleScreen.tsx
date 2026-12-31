'use client'
import Skeleton from 'react-loading-skeleton'
import type { ReactElement } from 'react'
import { UiLater, UiWaiting } from '@/frontend/components/ui'
import { WikiArticlePage } from '@/frontend/features/wiki/components/article/WikiArticlePage'
import { WikiSubjectName } from '@/frontend/features/wiki/components/article/WikiSubjectName'
import { WikiFrame } from '@/frontend/features/wiki/components/pages/WikiFrame'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface WikiArticleScreenProps {
  slug: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function WikiArticleScreen({ slug }: WikiArticleScreenProps): ReactElement {
  const { t } = useApp()
  const title = (
    <UiLater fallback={t('wiki.title')}>
      <WikiSubjectName slug={slug} />
    </UiLater>
  )
  return (
    <WikiFrame title={title} back={{ label: t('wiki.title'), to: '/wiki' }}>
      <UiWaiting fallback={<Skeleton count={12.5} />}>
        <WikiArticlePage slug={slug} />
      </UiWaiting>
    </WikiFrame>
  )
}

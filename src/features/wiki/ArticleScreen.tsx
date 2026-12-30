'use client'
import type { ReactElement } from 'react'
import { Header, Later, Waits } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { ArticlePage } from './ArticlePage'
import { SubjectOf } from './SubjectOf'

export function ArticleScreen({ slug }: { slug: string }): ReactElement {
  const { t } = useApp()
  const title = (
    <Later instead={t('wiki.title')}>
      <SubjectOf slug={slug} />
    </Later>
  )
  return (
    <div className="reading">
      <Header title={title} back={{ label: t('wiki.title'), to: '/wiki' }} />
      <Waits name="wiki.article">
        <ArticlePage slug={slug} />
      </Waits>
    </div>
  )
}

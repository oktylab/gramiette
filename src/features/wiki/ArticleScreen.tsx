'use client'
import type { ReactNode } from 'react'
import { Empty, Header, Skeleton } from '@/components/ui'
import { Article } from '@/components/wiki/Article'
import { useWiki } from '@/components/wiki/useWiki'
import { useApp } from '@/page/app/useApp'

export function ArticleScreen({ slug }: { slug: string }): ReactNode {
  const { t, fmt } = useApp()
  const wiki = useWiki()
  const page = wiki?.pages.find((one) => one.slug === slug)
  return (
    <div className="reading">
      <Header
        title={page ? t(`wiki.group.${page.group}`) : t('wiki.title')}
        back={{ label: t('wiki.title'), to: '/wiki' }}
      />
      {!wiki && (
        <>
          <Skeleton height={40} width="70%" />
          <Skeleton height={300} />
        </>
      )}
      {wiki && !page && <Empty icon="book" title={t('wiki.none')} />}
      {wiki && page && (
        <>
          <h1 className="text-[1.75rem] leading-tight font-[650] tracking-[-.03em]">{page.title}</h1>
          <p className="muted mt-2 mb-7 text-[1.0625rem] leading-snug">{page.summary}</p>
          <Article body={page.body} refs={wiki.refs} />
          {page.updated && <p className="small muted mt-6">{t('wiki.updated', { date: fmt.date(page.updated) })}</p>}
        </>
      )}
    </div>
  )
}

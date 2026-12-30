import type { ReactElement } from 'react'
import { Empty } from '@/components/ui'
import { useWiki } from '@/components/wiki/useWiki'
import { useApp } from '@/page/app/useApp'
import { Article } from './article/Article'

export function ArticlePage({ slug }: { slug: string }): ReactElement {
  const { t, fmt } = useApp()
  const { pages, refs } = useWiki()
  const page = pages.find((one) => one.slug === slug)
  if (!page) return <Empty icon="book" title={t('wiki.none')} />
  return (
    <>
      <h1 className="text-[1.75rem] leading-tight font-[650] tracking-[-.03em]">{page.title}</h1>
      <p className="muted mt-2 mb-7 text-[1.0625rem] leading-snug">{page.summary}</p>
      <Article body={page.body} refs={refs} />
      {page.updated && <p className="small muted mt-6">{t('wiki.updated', { date: fmt.date(page.updated) })}</p>}
    </>
  )
}

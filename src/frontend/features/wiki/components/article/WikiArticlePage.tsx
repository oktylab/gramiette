import type { ReactElement } from 'react'
import { UiEmpty } from '@/frontend/components/ui'
import { useWiki } from '@/frontend/hooks/useWiki'
import { useApp } from '@/frontend/hooks/app/useApp'
import { WikiArticle } from './WikiArticle'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface WikiArticlePageProps {
  slug: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function WikiArticlePage({ slug }: WikiArticlePageProps): ReactElement {
  const { t, fmt } = useApp()
  const { pages, refs } = useWiki()
  const page = pages.find((one) => one.slug === slug)
  if (!page) return <UiEmpty icon="book" title={t('wiki.none')} />
  return (
    <>
      <h2 className="text-28 leading-1.25 font-650 tracking-30">{page.title}</h2>
      <p className="mt-8 mb-28 text-17 leading-[1.375] text-label-2">{page.summary}</p>
      <WikiArticle body={page.body} refs={refs} />
      {page.updated && (
        <p className="mt-24 text-14/1.42 text-label-2">{t('wiki.updated', { date: fmt.date(page.updated) })}</p>
      )}
    </>
  )
}

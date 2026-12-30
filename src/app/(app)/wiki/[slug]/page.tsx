import type { ReactNode } from 'react'
import { WIKI_SLUGS } from '@/components/wiki/slugs.gen'
import { ArticleScreen } from '@/features/wiki/ArticleScreen'

interface Slug {
  slug: string
}

export const dynamicParams = false

export const generateStaticParams = (): Slug[] => WIKI_SLUGS.map((slug) => ({ slug }))

export default async function Page({ params }: { params: Promise<Slug> }): Promise<ReactNode> {
  return <ArticleScreen slug={(await params).slug} />
}

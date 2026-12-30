import type { ReactElement } from 'react'
import { useWiki } from '@/components/wiki/useWiki'
import { useApp } from '@/page/app/useApp'

export function SubjectOf({ slug }: { slug: string }): ReactElement {
  const { t } = useApp()
  const page = useWiki().pages.find((one) => one.slug === slug)
  return <>{page ? t(`wiki.group.${page.group}`) : t('wiki.title')}</>
}

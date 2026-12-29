import Link from 'next/link'
import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { News } from './news'

interface NewsLineProps {
  news: News
  /** for one without a page */
  onOpen: () => void
  onClose: () => void
}

export function NewsLine({ news, onOpen, onClose }: NewsLineProps): ReactElement {
  const { t } = useApp()
  const line = (
    <>
      <Icon name={news.icon} />
      <span className="min-w-0 flex-1">{news.text}</span>
    </>
  )
  return (
    <div className="status">
      {news.href ? (
        <Link href={news.href}>{line}</Link>
      ) : (
        <button type="button" onClick={onOpen}>
          {line}
        </button>
      )}
      <button type="button" className="iconbtn bare sm" aria-label={t('common.close')} onClick={onClose}>
        <Icon name="xmark" />
      </button>
    </div>
  )
}

import Link from 'next/link'
import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { News } from './news'

export function NewsLine({ news, onClose }: { news: News; onClose: () => void }): ReactElement {
  const { t } = useApp()
  return (
    <div className="status">
      <Link href={news.href}>
        <Icon name={news.icon} />
        <span className="min-w-0 flex-1">{news.text}</span>
      </Link>
      <button type="button" className="iconbtn bare sm" aria-label={t('common.close')} onClick={onClose}>
        <Icon name="xmark" />
      </button>
    </div>
  )
}

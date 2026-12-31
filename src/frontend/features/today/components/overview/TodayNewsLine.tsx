import type { ReactElement } from 'react'
import { UiIcon, UiIconButton, UiPageLink } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { TodayNews } from '@/frontend/features/today/utils/todayNews'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayNewsLineProps {
  news: TodayNews
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayNewsLine({ news, onClose }: TodayNewsLineProps): ReactElement {
  const { t } = useApp()
  return (
    <div className="mb-group flex min-h-44 items-center gap-4 px-4 text-15 text-label-2">
      <UiPageLink href={news.href} className="flex min-h-44 min-w-0 flex-1 items-center gap-10">
        <UiIcon name={news.icon} />
        <span className="min-w-0 flex-1">{news.text}</span>
      </UiPageLink>
      <UiIconButton look="small" icon="xmark" label={t('common.close')} onClick={onClose} />
    </div>
  )
}

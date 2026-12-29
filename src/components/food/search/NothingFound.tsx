import type { ReactElement, ReactNode } from 'react'
import { Empty } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

export function NothingFound({ words, children }: { words: string; children: ReactNode }): ReactElement {
  const { t } = useApp()
  return (
    <Empty
      icon="magnifier"
      title={words ? t('food.noResults', { q: words }) : t('food.noneHere')}
      action={children && <div className="grid w-full max-w-[340px] gap-2">{children}</div>}
    />
  )
}

import { useMutation } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { UiEmpty, UiRow, UiButton, UiPanel } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { tidyName } from '@/frontend/utils/format/formatFoodName'
import { useLibraryDeleted } from '@/frontend/features/library/hooks/useLibraryDeleted'
import { foodMutations } from '@/frontend/queries/foodMutations'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface LibraryDeletedFoodsProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function LibraryDeletedFoods(_props: LibraryDeletedFoodsProps): ReactElement {
  const { t } = useApp()
  const { mutate: restore } = useMutation({
    ...foodMutations.restore(),
    onSuccess: ({ item }) => noticeToasts.show(t('library.restored'), { about: tidyName(item.name) }),
  })
  const { items } = useLibraryDeleted()
  if (!items.length) return <UiEmpty icon="trash" title={t('library.noDeleted')} />

  return (
    <UiPanel>
      {items.map(({ id, name, brand }) => (
        <UiRow key={id} title={<span className="line-clamp-2">{name}</span>} subtitle={brand}>
          <UiButton size="small" onClick={() => restore(id)}>
            {t('library.restore')}
          </UiButton>
        </UiRow>
      ))}
    </UiPanel>
  )
}

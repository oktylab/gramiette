'use client'

import { useApp } from '@/frontend/hooks/app/useApp'
import Skeleton from 'react-loading-skeleton'
import type { ReactElement } from 'react'
import { UiHeader, UiWaitCard, UiWaiting } from '@/frontend/components/ui'
import { useAppPath } from '@/frontend/hooks/app/useAppPath'
import { useAppQuery } from '@/frontend/hooks/app/useAppQuery'
import { LibraryRecipeEditor } from '@/frontend/features/library/components/editor/LibraryRecipeEditor'
import { LibraryRecipeLoaded } from '@/frontend/features/library/components/recipe/LibraryRecipeLoaded'
import { newRecipeDraft } from '@/frontend/features/library/utils/libraryRecipeDraft'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface LibraryRecipeScreenProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function LibraryRecipeScreen(_props: LibraryRecipeScreenProps): ReactElement {
  const { t } = useApp()
  const id = useAppPath().split('/').findLast(Boolean) ?? 'new'
  const query = useAppQuery()
  const copyId = query.get('copy')
  const use = query.get('edit') ? 'edit' : 'view'
  const waits = (
    <>
      <UiHeader title={<Skeleton width="8em" />} back={{ label: t('common.back'), to: '/library' }} />
      <UiWaitCard />
    </>
  )
  if (id === 'new')
    return copyId ? <LibraryRecipeLoaded id={copyId} use="copy" /> : <LibraryRecipeEditor start={newRecipeDraft()} />
  return (
    <UiWaiting key={use} fallback={waits}>
      <LibraryRecipeLoaded key={id} id={id} use={use} />
    </UiWaiting>
  )
}

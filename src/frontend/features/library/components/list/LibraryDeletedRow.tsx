import { type ReactElement, useState } from 'react'
import { UiRow, UiSheet, UiPanel } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useLibraryDeleted } from '@/frontend/features/library/hooks/useLibraryDeleted'
import { LibraryDeletedFoods } from './LibraryDeletedFoods'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface LibraryDeletedRowProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function LibraryDeletedRow(_props: LibraryDeletedRowProps): ReactElement | null {
  const { t } = useApp()
  const [isOpen, setIsOpen] = useState(false)
  const count = useLibraryDeleted().items.length
  if (!count && !isOpen) return null
  return (
    <>
      <UiPanel>
        <UiRow icon="trash" title={t('library.deleted')} value={count} hasChevron onClick={() => setIsOpen(true)} />
      </UiPanel>
      <UiSheet isOpen={isOpen} onClose={() => setIsOpen(false)} title={t('library.deleted')}>
        <LibraryDeletedFoods />
      </UiSheet>
    </>
  )
}

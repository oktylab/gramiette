import type { ReactElement } from 'react'
import { IconButton } from '@/components/ui'
import type { Correcting } from '@/features/activity/parts/useCorrecting'
import type { Corrections } from '@/features/activity/parts/useCorrections'
import { useApp } from '@/page/app/useApp'

interface SavedCornerProps {
  correcting: Correcting
  corrections: Corrections
  onRemove: () => void
}

// What can be done with the way: put it right or delete it, and while it is put right, take the last back or be done.
export function SavedCorner({ correcting, corrections, onRemove }: SavedCornerProps): ReactElement {
  const { t } = useApp()
  const { isOpen, open, done } = correcting
  return (
    <div className="act-corner more">
      {!isOpen && <IconButton icon="pencil" label={t('act.part.fix')} onClick={open} />}
      {!isOpen && <IconButton icon="trash" label={t('common.delete')} onClick={onRemove} />}
      {isOpen && corrections.all.length > 0 && (
        <IconButton icon="undo" label={t('common.undo')} onClick={corrections.undo} />
      )}
      {isOpen && <IconButton icon="check" label={t('common.done')} onClick={done} />}
    </div>
  )
}

import type { ReactElement } from 'react'
import { Segmented } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

interface AutoOrOwnProps {
  title: string
  isOwn: boolean
  /** what the app picks, in words */
  automatic: string | null
  onOwn: (isOwn: boolean) => void
}

// Who picks the number, and which one it is when the app does.
export function AutoOrOwn({ title, isOwn, automatic, onOwn }: AutoOrOwnProps): ReactElement {
  const { t } = useApp()
  return (
    <>
      <div className="mb-3">
        <Segmented
          label={title}
          value={isOwn ? 'own' : 'auto'}
          onChange={(choice) => onOwn(choice === 'own')}
          options={[
            { value: 'auto', label: t('you.set.auto') },
            { value: 'own', label: t('you.set.own') },
          ]}
        />
      </div>
      {!isOwn && automatic && <p className="fig py-3 text-center">{automatic}</p>}
    </>
  )
}

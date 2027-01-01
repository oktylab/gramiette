import { type ReactElement, useState } from 'react'
import { UiButton, UiIcon, UiLater } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { AddOtherLazy } from './AddOtherLazy'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AddOtherLogsProps {
  date: string
  onQuick: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function AddOtherLogs({ date, onQuick }: AddOtherLogsProps): ReactElement {
  const { t } = useApp()
  const [open, setOpen] = useState<'drink' | 'weight' | null>(null)
  const others = [
    { icon: 'bolt', label: t('food.quickEntry'), onClick: onQuick },
    { icon: 'cup', label: t('food.other.drink'), onClick: () => setOpen('drink') },
    { icon: 'scale', label: t('food.other.weight'), onClick: () => setOpen('weight') },
  ]
  return (
    <div className="@container mb-4">
      <div className="-mx-8 flex flex-wrap justify-between">
        {others.map(({ icon, label, onClick }) => (
          <UiButton key={icon} look="bare" size="word" onClick={onClick}>
            <span className="flex items-center gap-7">
              <UiIcon name={icon} look="spare" />
              {label}
            </span>
          </UiButton>
        ))}
      </div>
      {open && (
        <UiLater>
          <AddOtherLazy is={open} date={date} onClose={() => setOpen(null)} />
        </UiLater>
      )}
    </div>
  )
}

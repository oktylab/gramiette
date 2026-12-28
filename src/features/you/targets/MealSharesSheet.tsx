import type { ReactElement } from 'react'
import { Item } from '@/components/settings/Item'
import { Sheet, Stepper } from '@/components/ui'
import { clamp } from '@/domain/numbers'
import { useApp } from '@/page/app/useApp'
import { ShareTotal } from './ShareTotal'
import { useMealShares } from './useMealShares'

export function MealSharesSheet({
  energy,
  onClose,
}: {
  energy: number | undefined
  onClose: () => void
}): ReactElement {
  const { t, fmt } = useApp()
  const { meals, total, setShare } = useMealShares()
  return (
    <Sheet open onClose={onClose} title={t('you.split')}>
      <div className="sect-b">
        {meals.map(({ id, name, percent }) => (
          <Item key={id}>
            <div className="you-seg">
              <span className="flex flex-wrap justify-between gap-x-3">
                <span className="lrow-t min-w-0 break-words">{name}</span>
                {energy !== undefined && (
                  <span className="num flex-none text-label-2">{fmt.energy((energy * percent) / 100)}</span>
                )}
              </span>
              <Stepper
                step={5}
                max={100}
                unit="%"
                value={percent}
                ariaLabel={name}
                onChange={(value) => setShare(id, clamp(Math.round(value ?? 0), 0, 100))}
              />
            </div>
          </Item>
        ))}
        <Item>
          <ShareTotal title={t('you.split.sum')} total={total} />
        </Item>
      </div>
    </Sheet>
  )
}

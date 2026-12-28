import { type ReactElement, useState } from 'react'
import { Item } from '@/components/settings/Item'
import { SwitchRow } from '@/components/settings/SwitchRow'
import { useApp } from '@/page/app/useApp'
import { MealSharesSheet } from './MealSharesSheet'
import { ShareTotal } from './ShareTotal'
import { useMealShares } from './useMealShares'

export function MealShares({ energy }: { energy: number | undefined }): ReactElement {
  const { t } = useApp()
  const { enabled, total, set } = useMealShares()
  const [isOpen, setIsOpen] = useState(false)
  return (
    <>
      <SwitchRow
        id="split"
        title={t('you.split')}
        checked={enabled}
        disabled={!energy}
        onChange={(on) => set({ enabled: on })}
      />
      {enabled && (
        <Item>
          <ShareTotal title={t('you.split.on')} total={total} onClick={() => setIsOpen(true)} />
        </Item>
      )}
      {isOpen && <MealSharesSheet energy={energy} onClose={() => setIsOpen(false)} />}
    </>
  )
}

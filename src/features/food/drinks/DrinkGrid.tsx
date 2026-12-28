'use client'
import type { ReactElement } from 'react'
import { type DrinkKind, DRINKS } from '@/config/drinks'
import { useApp } from '@/page/app/useApp'
import { DrinkTile } from './DrinkTile'

interface DrinkGridProps {
  onPick: (kind: DrinkKind) => void
  onScan: () => void
}

// The values of these are typical ones, so a scan stands beside them for the exact one.
export function DrinkGrid({ onPick, onScan }: DrinkGridProps): ReactElement {
  const { t } = useApp()
  return (
    <div className="fdrinks">
      {DRINKS.map((kind) => (
        <DrinkTile key={kind.id} icon={kind.icon} name={t(`drinks.kind.${kind.id}`)} onClick={() => onPick(kind)} />
      ))}
      <DrinkTile icon="barcode" name={t('food.scan')} onClick={onScan} />
    </div>
  )
}

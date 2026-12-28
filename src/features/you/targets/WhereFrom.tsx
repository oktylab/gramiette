import { type ReactElement, useState } from 'react'
import { Row, Sheet } from '@/components/ui'
import type { WikiSlug } from '@/components/wiki/slugs.gen'
import type { MacroTargets } from '@/domain/targets'
import { useEnergyToday } from '@/features/you/useEnergyToday'
import { useApp } from '@/page/app/useApp'
import { MAIN_TARGETS, MORE_TARGETS, type TargetField, targetName } from './targetFields'
import { targetWhy } from './targetWhy'

const WIKI: Partial<Record<TargetField, WikiSlug>> = {
  energy: 'daily-burn',
  protein: 'protein',
  carbohydrate: 'carbohydrates',
  fat: 'dietary-fat',
  fibre: 'fibre-and-sugar',
  saturatedFat: 'dietary-fat',
  water: 'water',
}

// How the targets came about, all in one sheet; each leads to what the wiki says of it.
export function WhereFrom({ targets }: { targets: MacroTargets }): ReactElement | null {
  const words = useApp()
  const { t } = words
  const { data } = useEnergyToday()
  const [isOpen, setIsOpen] = useState(false)
  if (!data?.ready) return null
  const title = t('you.targets.where')
  const reasons = [...MAIN_TARGETS, ...MORE_TARGETS].flatMap((field) => {
    const why = targetWhy(field, targets[field], data, words)
    return why ? [{ field, why }] : []
  })
  return (
    <>
      <Row title={title} chevron onClick={() => setIsOpen(true)} />
      <Sheet open={isOpen} onClose={() => setIsOpen(false)} title={title}>
        <div className="sect-b">
          {reasons.map(({ field, why }) => (
            <Row key={field} title={targetName(field, t)} subtitle={why} chevron href={`/wiki/${WIKI[field]}`} />
          ))}
        </div>
      </Sheet>
    </>
  )
}

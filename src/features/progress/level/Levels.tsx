'use client'
import type { ReactElement } from 'react'
import { Card } from '@/components/ui'
import type { ReadyEnergy } from '@/contracts/energy'
import { round10 } from '@/domain/numbers'
import { useApp } from '@/page/app/useApp'
import { Level } from './Level'
import { levelsOf } from './levelsOf'
import { TargetLevel } from './TargetLevel'

export function Levels({ energy }: { energy: ReadyEnergy }): ReactElement {
  const { t, fmt } = useApp()
  const { eaten, burned, target, most } = levelsOf(energy)
  return (
    <Card title={t('progress.levels', { n: energy.basis.days })}>
      <div className="levels">
        {eaten !== null && (
          <Level name={t('progress.eat')} value={fmt.energy(round10(eaten))} parts={[{ share: eaten / most }]} />
        )}
        <Level name={t('progress.burn')} value={`~${fmt.energy(round10(burned))}`} parts={[{ share: burned / most }]} />
        {target && <TargetLevel target={target} most={most} />}
      </div>
    </Card>
  )
}

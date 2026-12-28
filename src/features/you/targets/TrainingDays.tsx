import { type ReactElement, useState } from 'react'
import { Item } from '@/components/settings/Item'
import { SwitchRow } from '@/components/settings/SwitchRow'
import { Row } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { TrainingSheet } from './TrainingSheet'
import { useTrainingDays } from './useTrainingDays'

export function TrainingDays({ energy }: { energy: number | undefined }): ReactElement {
  const { t, fmt } = useApp()
  const { conf, set } = useTrainingDays()
  const [isOpen, setIsOpen] = useState(false)
  const isCustom = conf.source === 'custom'
  return (
    <>
      <SwitchRow
        id="training"
        title={t('you.training')}
        checked={conf.enabled}
        disabled={!energy}
        onChange={(enabled) => set({ enabled })}
      />
      {conf.enabled && (
        <Item>
          <Row
            title={t(isCustom ? 'you.training.custom' : 'you.training.weekdays')}
            value={
              isCustom ? undefined : (
                <span className="num">{`${conf.weekdays.length} x ${fmt.energy(conf.extraKcal)}`}</span>
              )
            }
            chevron
            onClick={() => setIsOpen(true)}
          />
        </Item>
      )}
      {isOpen && <TrainingSheet energy={energy ?? 0} onClose={() => setIsOpen(false)} />}
    </>
  )
}

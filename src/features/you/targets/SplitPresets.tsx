import type { ReactElement } from 'react'
import { CheckRow } from '@/components/ui'
import { MACRO_CODES } from '@/domain/macros'
import { useApp } from '@/page/app/useApp'
import { gramsOf, type Macros, SPLIT_IDS, type SplitId, SPLITS } from './macroMaths'

interface SplitPresetsProps {
  energy: number
  chosen: SplitId | undefined
  onSplit: (macros: Macros) => void
}

export function SplitPresets({ energy, chosen, onSplit }: SplitPresetsProps): ReactElement {
  const { t } = useApp()
  return (
    <div className="sect-b">
      {SPLIT_IDS.map((id) => (
        <CheckRow
          key={id}
          title={t(`you.targets.style.${id}`)}
          value={`${MACRO_CODES.map((macro) => SPLITS[id][macro]).join(', ')} %`}
          isChosen={id === chosen}
          onChoose={() => onSplit(gramsOf(energy, SPLITS[id]))}
        />
      ))}
    </div>
  )
}

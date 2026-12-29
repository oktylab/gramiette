import { type ReactElement, useState } from 'react'
import { Item } from '@/components/settings/Item'
import { Row } from '@/components/ui'
import { MACRO_CODES } from '@/domain/macros'
import type { MacroTargets } from '@/domain/targets'
import { useMathsSettings } from '@/features/you/maths/useMathsSettings'
import { useApp } from '@/page/app/useApp'
import { type Macros, type PerKg, sharesOf } from './macroMaths'
import { SplitSheet } from './SplitSheet'

export function SplitRow({ draft, onSplit }: { draft: MacroTargets; onSplit: (macros: Macros) => void }): ReactElement {
  const { t } = useApp()
  const { values, change } = useMathsSettings()
  const [isOpen, setIsOpen] = useState(false)
  const { energy } = draft
  const shares = sharesOf(draft)
  const byWeight = values.proteinBasis === 'weight'
  const perKg =
    byWeight && values.proteinPerKg ? { protein: values.proteinPerKg, fat: values.fatPerKg ?? values.fatAuto } : null
  const percents = shares ? `${MACRO_CODES.map((macro) => shares[macro]).join(', ')} %` : t('you.none')

  // grams per kg are kept by the check-in as the weight moves; any other split lets go of them
  function split(macros: Macros, rates?: PerKg): void {
    setIsOpen(false)
    onSplit(macros)
    if (rates) void change({ proteinBasis: 'weight', proteinPerKg: rates.protein, fatPerKg: rates.fat })
    else if (byWeight) void change({ proteinBasis: 'lean', proteinPerKg: null, fatPerKg: null })
  }

  return (
    <Item id="style">
      <Row
        title={t('you.targets.style')}
        value={perKg ? t('you.targets.style.weight') : percents}
        chevron
        onClick={energy ? () => setIsOpen(true) : undefined}
      />
      {isOpen && energy && (
        <SplitSheet energy={energy} current={draft} perKg={perKg} onClose={() => setIsOpen(false)} onSplit={split} />
      )}
    </Item>
  )
}

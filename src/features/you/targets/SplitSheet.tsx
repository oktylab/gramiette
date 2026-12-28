import { type ReactElement, useState } from 'react'
import { Segmented, Sheet } from '@/components/ui'
import type { MacroTargets } from '@/domain/targets'
import { useApp } from '@/page/app/useApp'
import { type Macros, type PerKg, sharesOf, splitOf, SPLITS } from './macroMaths'
import { SplitByWeight } from './SplitByWeight'
import { SplitPercents } from './SplitPercents'
import { SplitPresets } from './SplitPresets'
import { useLastWeight } from './useLastWeight'

// Good for who trains, where nothing was set yet.
const FIRST_RATES: PerKg = { protein: 2, fat: 0.8 }

interface SplitSheetProps {
  energy: number
  current: MacroTargets
  /** the split goes by body weight already */
  perKg: PerKg | null
  onClose: () => void
  onSplit: (macros: Macros, perKg?: PerKg) => void
}

// How the energy is shared between protein, carbs and fat.
export function SplitSheet({ energy, current, perKg, onClose, onSplit }: SplitSheetProps): ReactElement {
  const { t } = useApp()
  const kg = useLastWeight()
  const shares = sharesOf(current)
  const chosen = shares ? splitOf(shares) : undefined
  const [view, setView] = useState<'presets' | 'percents' | 'weight'>(firstView)
  const [percents, setPercents] = useState(shares ?? SPLITS.balanced)
  const [typed, setTyped] = useState(perKg)
  const perKgOf = (grams: number | undefined, first: number): number =>
    kg && grams ? Math.round((grams / kg) * 10) / 10 : first
  const rates = typed ?? {
    protein: perKgOf(current.protein, FIRST_RATES.protein),
    fat: perKgOf(current.fat, FIRST_RATES.fat),
  }

  function firstView(): 'presets' | 'percents' | 'weight' {
    if (perKg) return 'weight'
    return chosen || !shares ? 'presets' : 'percents'
  }

  return (
    <Sheet open onClose={onClose} title={t('you.targets.style')}>
      <Segmented
        label={t('you.targets.style')}
        value={view}
        onChange={setView}
        options={[
          { value: 'presets', label: t('you.targets.style.ready') },
          { value: 'percents', label: '%' },
          ...(kg ? [{ value: 'weight' as const, label: 'g/kg' }] : []),
        ]}
      />
      <div className="mt-4">
        {view === 'presets' && <SplitPresets energy={energy} chosen={chosen} onSplit={onSplit} />}
        {view === 'percents' && (
          <SplitPercents energy={energy} percents={percents} onChange={setPercents} onSplit={onSplit} />
        )}
        {view === 'weight' && kg && (
          <SplitByWeight energy={energy} kg={kg} rates={rates} onChange={setTyped} onSplit={onSplit} />
        )}
      </div>
    </Sheet>
  )
}

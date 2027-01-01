import type { MacroTargets } from '@/shared/schemas/energy/targets'
import type { ReactElement } from 'react'
import { NUTRIENT_MACRO_COLOR } from '@/frontend/config/nutrients/nutrient'
import { MACRO_CODES } from '@/shared/enums/nutrients'
import { KCAL_PER_G } from '@/shared/config/nutrients/nutrients'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface SetupMacroSplitProps {
  targets: MacroTargets
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function SetupMacroSplit({ targets }: SetupMacroSplitProps): ReactElement {
  const { t, fmt } = useApp()
  const inGrams = (grams: number | undefined): string => (grams === undefined ? '?' : `${fmt.num(grams, 0)} g`)
  return (
    <>
      <div className="flex h-6 gap-2 overflow-hidden rounded-pill" aria-hidden="true">
        {MACRO_CODES.map((code) => (
          <i
            key={code}
            className="min-w-0 basis-0 rounded-[2px]"
            style={{ background: NUTRIENT_MACRO_COLOR[code], flexGrow: (targets[code] ?? 0) * KCAL_PER_G[code] }}
          />
        ))}
      </div>
      <dl className="mt-12 grid grid-cols-[repeat(auto-fit,minmax(4.75rem,1fr))] gap-8">
        {MACRO_CODES.map((code) => (
          <div key={code} className="min-w-0">
            <dt className="text-14/1.42 text-label-2">{t(`nutrient.${code}`)}</dt>
            <dd className="text-18 font-600 tracking-20 tabular-nums">{inGrams(targets[code])}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}

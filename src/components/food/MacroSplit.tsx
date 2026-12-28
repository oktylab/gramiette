import type { ReactNode } from 'react'
import type { MacroTargets } from '@/domain/targets'
import { useApp } from '@/page/app/useApp'

const MACROS = [
  { code: 'protein', kcalPerG: 4, color: 'var(--protein)' },
  { code: 'carbohydrate', kcalPerG: 4, color: 'var(--carbs)' },
  { code: 'fat', kcalPerG: 9, color: 'var(--fat)' },
] as const

// Protein, carbs and fat as one bar by their share of the energy, with the grams under it.
export function MacroSplit({ targets }: { targets: MacroTargets }): ReactNode {
  const { t, fmt } = useApp()
  const inGrams = (grams: number | undefined): string => (grams === undefined ? '?' : `${fmt.num(grams, 0)} g`)
  return (
    <>
      <div className="flex h-1.5 gap-[2px] overflow-hidden rounded-full" aria-hidden="true">
        {MACROS.map(({ code, kcalPerG, color }) => (
          <i
            key={code}
            className="min-w-0 rounded-[2px]"
            style={{ background: color, flexGrow: (targets[code] ?? 0) * kcalPerG, flexBasis: 0 }}
          />
        ))}
      </div>
      <dl className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(4.75rem,1fr))] gap-2">
        {MACROS.map(({ code }) => (
          <div key={code} className="flex min-w-0 flex-col-reverse justify-end">
            <dt className="small muted">{t(`nutrient.${code}`)}</dt>
            <dd className="num text-[1.125rem] font-[600] tracking-[-.02em]">{inGrams(targets[code])}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}

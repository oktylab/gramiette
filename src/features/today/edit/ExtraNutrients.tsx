import type { ReactElement } from 'react'
import { Chips } from '@/components/ui'
import { OVERVIEW_TILES, overviewOf, overviewToKeep } from '@/config/overviewLayout'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/prefs/usePrefs'

// Fat stands in the overview already.
const OFFERED = OVERVIEW_TILES.filter((code) => code !== 'fat')

export function ExtraNutrients(): ReactElement {
  const { t, user } = useApp()
  const save = usePrefs()
  const { overview } = user.settings
  const chosen = overviewOf(overview).tiles
  function toggle(code: (typeof OVERVIEW_TILES)[number]): void {
    const tiles = chosen.includes(code) ? chosen.filter((other) => other !== code) : [...chosen, code]
    void save({ settings: { overview: overviewToKeep({ ...overview, tiles }) } })
  }
  return (
    <>
      <div className="lbl !mt-6">{t('today.edit.extra')}</div>
      <Chips
        wrap
        value={chosen}
        onChange={toggle}
        options={OFFERED.map((value) => ({ value, label: t(`nutrient.${value}`) }))}
      />
    </>
  )
}

import type { ReactElement } from 'react'
import { Info, Row, SelectRow, Switch } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { Item } from '@/components/settings/Item'
import { NumberRow } from './NumberRow'
import { inUnits, type Registry, type SettingValue, type SettingValues, type Words } from './registry'

export interface SettingProps {
  settings: Registry
  values: SettingValues
  words: Words
  /** what it does, in one line: said where it is changed, never under its row */
  why?: string | null
  /** the same for one of its options */
  optionWhy?: (option: string) => string | undefined
  /** what the app works out for a number it picks by itself */
  automatic?: Record<string, number>
  onChange: (change: SettingValues) => void
}

// One setting, drawn from its spec. One of the kind `own` has a page that draws it.
export function SettingRow({
  id,
  settings,
  values,
  words,
  why,
  optionWhy,
  automatic,
  onChange,
}: SettingProps & { id: string }): ReactElement | null {
  const { fmt } = useApp()
  const kept = settings.specs[id]
  if (!kept || kept.kind === 'own') return null
  const spec = inUnits(kept, fmt)
  const value = values[id] ?? null
  const title = words(id)

  function change(next: SettingValue): void {
    if (next !== value) onChange({ [id]: next })
  }

  return (
    <Item id={id}>
      {spec.kind === 'toggle' && (
        <Row title={title}>
          {why && <Info title={title}>{why}</Info>}
          <Switch checked={value === true} onChange={(isOn) => change(isOn)} label={title} />
        </Row>
      )}
      {spec.kind === 'choice' && (
        <SelectRow
          title={title}
          about={why}
          value={String(value)}
          options={spec.options.map((option) => ({
            value: option,
            label: words(id, option),
            subtitle: optionWhy?.(option),
          }))}
          onChange={(option) => change(option)}
        />
      )}
      {(spec.kind === 'number' || spec.kind === 'auto') && (
        <NumberRow
          title={title}
          why={why}
          spec={spec}
          value={typeof value === 'number' ? value : null}
          automatic={automatic?.[id]}
          onChange={(number) => change(number)}
        />
      )}
    </Item>
  )
}

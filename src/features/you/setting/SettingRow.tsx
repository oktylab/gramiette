import type { ReactElement } from 'react'
import { Info, Item, Row, SelectRow, Switch } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { inUnits } from './inUnits'
import { NumberRow } from './NumberRow'
import type { Registry, SettingValue, SettingValues, Words } from './registry'

interface SettingProps {
  settings: Registry
  values: SettingValues
  words: Words
  why?: string | null
  optionWhy?: (option: string) => string | undefined
  automatic?: Record<string, number>
  onChange: (change: SettingValues) => void
}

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

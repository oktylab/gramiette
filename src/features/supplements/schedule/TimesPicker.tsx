'use client'
import type { ReactElement } from 'react'
import { Chips, Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { OwnTimePill } from './OwnTimePill'
import { nameOf, TIME_NAMES, type TimeName, timeOf } from './times'

interface TimesPickerProps {
  /** HH:MM, the earliest first */
  value: string[]
  onChange: (times: string[]) => void
}

export function TimesPicker({ value, onChange }: TimesPickerProps): ReactElement {
  const { t } = useApp()
  const add = (time: string): void => onChange([...value, time].sort())
  const drop = (time: string): void => onChange(value.filter((kept) => kept !== time))
  const flip = (time: string): void => (value.includes(time) ? drop(time) : add(time))
  return (
    <div className="flex flex-wrap items-center gap-2 [&>.chips]:!contents">
      <Chips<TimeName>
        wrap
        label={t('supplements.times')}
        value={value.flatMap((time) => nameOf(time) ?? [])}
        onChange={(name) => flip(timeOf(name))}
        options={TIME_NAMES.map((name) => ({ value: name, label: t(`supplements.time.${name}`) }))}
      />
      {value
        .filter((time) => !nameOf(time))
        .map((time) => (
          <button
            key={time}
            type="button"
            className="chip on"
            aria-label={t('supplements.dropTime.aria', { time })}
            onClick={() => drop(time)}
          >
            {time}
            <Icon name="xmark" />
          </button>
        ))}
      <OwnTimePill onTime={(time) => !value.includes(time) && add(time)} />
    </div>
  )
}

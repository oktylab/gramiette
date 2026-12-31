import { type ReactElement, useState } from 'react'
import { MOST_AMOUNT } from '@/shared/config/foods/limits'
import { clamp } from '@/shared/utils/numbers'
import { UiCounter } from '@/frontend/components/ui/counter/UiCounter'
import { UI_NUMBER_LOOKS, UI_NUMBER_PART_LOOKS } from '@/frontend/config/ui/uiFieldLooks'
import { useUiDecimalPoint } from '@/frontend/hooks/ui/useUiDecimalPoint'
import { useUiPlace } from '@/frontend/hooks/ui/useUiPlace'
import { useUiSelectOnTap } from '@/frontend/hooks/ui/useUiSelectOnTap'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { countedText, typedNumber, type UiNumberLook, writtenNumber } from '@/frontend/utils/ui/uiTypedNumber'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiNumberFieldProps {
  label: string
  value: number | null
  onChange: (value: number | null) => void
  unit?: string | undefined
  look?: UiNumberLook | undefined
  takes?: { sums?: boolean; decimals?: number; max?: number }
  placeholder?: string | null | undefined
  name?: string | undefined
  enterKeyHint?: 'done' | 'next'
  hasFocus?: boolean | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiNumberField({
  label,
  value,
  onChange,
  unit,
  look = 'row',
  takes: { sums = false, decimals, max = MOST_AMOUNT } = {},
  placeholder,
  name,
  enterKeyHint = 'done',
  hasFocus,
}: UiNumberFieldProps): ReactElement {
  const point = useUiDecimalPoint()
  const looks = UI_NUMBER_LOOKS[useUiPlace()][look]
  const [text, setText] = useState(() => writtenNumber(value, point))
  const [mine, setMine] = useState(value)
  const { onBlur: endTap, ...selectOnTap } = useUiSelectOnTap()

  if (!Object.is(value, mine)) {
    setMine(value)
    setText(writtenNumber(value, point))
  }

  function type(next: string): void {
    const typed = typedNumber(next, sums)
    if (!typed.isNumber) return
    const number = typed.value === null ? null : clamp(typed.value, 0, max)
    setText(next)
    setMine(number)
    onChange(number)
  }

  function leave(): void {
    endTap()
    setText(writtenNumber(value, point))
  }

  const counted = countedText(look, value, { point, decimals })
  const hint = placeholder ?? '0'
  return (
    <label className={looks.box} data-value={look}>
      <span className={uiLooks(UI_NUMBER_PART_LOOKS.figure, looks.figure)} data-text={counted || text || hint}>
        <input
          className={uiLooks(UI_NUMBER_PART_LOOKS.input, looks.input, !!counted && UI_NUMBER_PART_LOOKS.counted)}
          data-sum={sums ? '' : undefined}
          inputMode="decimal"
          name={name}
          enterKeyHint={enterKeyHint}
          autoComplete="off"
          placeholder={hint}
          aria-label={label}
          autoFocus={hasFocus}
          value={text}
          {...selectOnTap}
          onBlur={leave}
          onKeyDown={({ key, currentTarget }) => key === 'Enter' && currentTarget.blur()}
          onChange={({ target }) => type(target.value)}
        />
        {counted && <UiCounter look="field" text={counted} value={Number(value)} />}
      </span>
      {unit && <span className={uiLooks(UI_NUMBER_PART_LOOKS.unit, looks.unit)}>{unit}</span>}
    </label>
  )
}

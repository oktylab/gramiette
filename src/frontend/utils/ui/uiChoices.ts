import type { UiOption } from './uiParts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function uiChoices<V extends string | number, More extends { label: UiOption['label'] }>(
  options: readonly ({ value: V } & More)[],
  chosen: NoInfer<V> | null,
  onPick: (value: V) => void,
): (More & UiOption)[] {
  return options.map((option) => ({
    ...option,
    isOn: option.value === chosen,
    onPick: () => onPick(option.value),
  }))
}

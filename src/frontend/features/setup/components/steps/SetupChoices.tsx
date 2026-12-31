import type { ReactElement } from 'react'
import { UiChoice, UiIcon } from '@/frontend/components/ui'
import type { UiEmoji } from '@/frontend/config/ui/uiEmojis'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'
import { uiEmoji } from '@/frontend/utils/ui/uiEmoji'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface SetupChoicesProps<T extends string> {
  label: string
  options: { value: T; label: string; picture?: UiEmoji }[]
  value: T | null
  onChange: (value: T) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function SetupChoices<T extends string>({
  label,
  options,
  value,
  onChange,
}: SetupChoicesProps<T>): ReactElement {
  const shown = options.map(({ value: is, label: name, picture }) => ({
    value: is,
    label: (
      <>
        {picture && <img className="size-36 flex-none" src={uiEmoji(picture)} alt="" />}
        <span className="min-w-0 flex-1">{name}</span>
        <UiIcon name="check" look="picked" />
      </>
    ),
  }))
  return <UiChoice look="cards" label={label} options={uiChoices(shown, value, onChange)} canRepeat />
}

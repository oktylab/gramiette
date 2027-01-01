import type { ReactElement } from 'react'
import { UiChoice, UiEmojiPicture, UiIcon } from '@/frontend/components/ui'
import type { UiEmoji } from '@/frontend/config/ui/uiEmojis'
import { useUiEmojiChoice } from '@/frontend/hooks/ui/useUiEmojiChoice'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface SetupChoicesProps<T extends string> {
  label: string
  options: { value: T; label: string; picture: UiEmoji }[]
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
  const { placeOf, move } = useUiEmojiChoice()
  const shown = options.map(({ value: is, label: name, picture }) => ({
    value: is,
    label: (
      <>
        <UiEmojiPicture name={picture} look="choice" place={placeOf(is)} />
        <span className="min-w-0 flex-1">{name}</span>
        <UiIcon name="check" look="picked" />
      </>
    ),
  }))
  function pick(next: T): void {
    onChange(next)
    move(next)
  }
  return <UiChoice look="cards" label={label} options={uiChoices(shown, value, pick)} />
}

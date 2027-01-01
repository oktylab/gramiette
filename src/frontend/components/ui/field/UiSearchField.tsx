import type { ReactElement, ReactNode, Ref } from 'react'
import { UiIcon } from '@/frontend/components/ui/icon/UiIcon'
import { UiIconButton } from '@/frontend/components/ui/icon/UiIconButton'
import { UI_SEARCH_INPUT_LOOK, UI_SEARCH_LOOKS } from '@/frontend/config/ui/uiFieldLooks'
import { UI_RIM_LOOK } from '@/frontend/config/ui/uiChoiceLooks'
import { useApp } from '@/frontend/hooks/app/useApp'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiSearchFieldProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  onOpen?: () => void
  hasFocus?: boolean
  look?: keyof typeof UI_SEARCH_LOOKS
  tool?: ReactNode
  end?: ReactNode
  ref?: Ref<HTMLInputElement>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiSearchField({
  value,
  onChange,
  placeholder,
  onOpen,
  hasFocus,
  look = 'page',
  tool,
  end,
  ref,
}: UiSearchFieldProps): ReactElement {
  const { t } = useApp()
  const label = placeholder ?? t('food.search')
  const looks = UI_SEARCH_LOOKS[look]
  return (
    <div className={uiLooks('flex items-center gap-10', looks.box)}>
      <div className={uiLooks('relative min-w-0', looks.field, UI_RIM_LOOK)}>
        <UiIcon look="search" name="magnifier" />
        <input
          className={UI_SEARCH_INPUT_LOOK}
          ref={ref}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder={label}
          aria-label={label}
          value={value}
          autoFocus={hasFocus}
          onClick={onOpen}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur()
          }}
        />
        {value && <UiIconButton look="clear" icon="xmark" label={t('food.clear')} onClick={() => onChange('')} />}
        {!value && tool}
      </div>
      {end}
    </div>
  )
}

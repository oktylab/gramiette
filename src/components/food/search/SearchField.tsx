import type { ReactElement, ReactNode, Ref } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

interface SearchFieldProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  /** a tap on it, not the focus the page gives by itself */
  onOpen?: () => void
  autoFocus?: boolean
  /** scrolls away with the page instead of staying at the top */
  still?: boolean
  /** beside the field: Cancel, or the button of the filters */
  end?: ReactNode
  ref?: Ref<HTMLInputElement>
}

export function SearchField({
  value,
  onChange,
  placeholder,
  onOpen,
  autoFocus,
  still,
  end,
  ref,
}: SearchFieldProps): ReactElement {
  const { t } = useApp()
  const label = placeholder ?? t('food.search')
  return (
    <div className={still ? 'fsearch still' : 'fsearch'}>
      <div className="fsearch-f">
        <Icon name="magnifier" />
        <input
          ref={ref}
          className="field"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder={label}
          aria-label={label}
          value={value}
          autoFocus={autoFocus}
          onClick={onOpen}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur()
          }}
        />
        {value && (
          <button type="button" className="iconbtn sm bare" aria-label={t('food.clear')} onClick={() => onChange('')}>
            <Icon name="xmark" />
          </button>
        )}
      </div>
      {end}
    </div>
  )
}

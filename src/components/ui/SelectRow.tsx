'use client'
import { type ReactElement, type ReactNode, useState } from 'react'
import { CheckRow } from './CheckRow'
import { Row } from './Row'
import { Sheet } from './Sheet'

const MANY = 8

interface Option<T> {
  value: T
  label: string
  subtitle?: string | undefined
  /** a flag or an icon in front */
  sign?: ReactNode
}

interface SelectRowProps<T> {
  title: ReactNode
  /** what is chosen here, said in the sheet */
  about?: string | null | undefined
  value: T
  options: Option<T>[]
  onChange: (value: T) => void
  sheetTitle?: string
  /** gives a long list a search */
  searchPlaceholder?: string
}

export function SelectRow<T extends string | number>({
  title,
  about,
  value,
  options,
  onChange,
  sheetTitle = typeof title === 'string' ? title : undefined,
  searchPlaceholder,
}: SelectRowProps<T>): ReactElement {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const chosen = options.find((option) => option.value === value)
  const hasSearch = !!searchPlaceholder && options.length > MANY
  const wanted = query.trim().toLowerCase()
  const shown = options.filter((option) => option.label.toLowerCase().includes(wanted))
  const now = chosen?.sign ? (
    <span className="signed">
      {chosen.sign}
      {chosen.label}
    </span>
  ) : (
    (chosen?.label ?? String(value))
  )
  const open = (): void => {
    setQuery('')
    setIsOpen(true)
  }
  const choose = (option: T): void => {
    setIsOpen(false)
    onChange(option)
  }
  return (
    <>
      <Row title={title} value={now} chevron onClick={open} />
      <Sheet open={isOpen} onClose={() => setIsOpen(false)} title={sheetTitle} full={hasSearch}>
        {about && <p className="mb-4 text-label-2">{about}</p>}
        {hasSearch && (
          <input
            className="field mb-3"
            type="search"
            value={query}
            onChange={({ target }) => setQuery(target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
          />
        )}
        <div className="sect-b">
          {shown.map((option) => (
            <CheckRow
              key={String(option.value)}
              sign={option.sign}
              title={option.label}
              subtitle={option.subtitle}
              isChosen={option.value === value}
              onChoose={() => choose(option.value)}
            />
          ))}
        </div>
      </Sheet>
    </>
  )
}

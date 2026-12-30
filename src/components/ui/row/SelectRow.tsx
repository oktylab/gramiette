'use client'
import { type ReactElement, type ReactNode, useState } from 'react'
import { SearchField } from '@/components/ui/field/SearchField'
import { Sheet } from '@/components/ui/sheet/Sheet'
import { CheckRow } from './CheckRow'
import { Row } from './Row'

const MANY = 8

interface Option<T> {
  value: T
  label: string
  subtitle?: string | undefined
  sign?: ReactNode
  px?: number
}

interface SelectRowProps<T> {
  title: ReactNode
  icon?: string
  about?: string | null | undefined
  value: T
  options: Option<T>[]
  onChange: (value: T) => void
  none?: string
  sheetTitle?: string
  searchPlaceholder?: string
}

export function SelectRow<T extends string | number>({
  title,
  icon,
  about,
  value,
  options,
  onChange,
  none,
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
    (chosen?.label ?? none ?? String(value))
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
      <Row {...(icon && { icon })} title={title} value={now} chevron onClick={open} />
      <Sheet open={isOpen} onClose={() => setIsOpen(false)} title={sheetTitle} full={hasSearch}>
        {about && <p className="mb-4 text-label-2">{about}</p>}
        {hasSearch && <SearchField still value={query} onChange={setQuery} placeholder={searchPlaceholder} />}
        <div className="sect-b">
          {shown.map((option) => (
            <CheckRow
              key={String(option.value)}
              sign={option.sign}
              title={option.px ? <span style={{ fontSize: option.px }}>{option.label}</span> : option.label}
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

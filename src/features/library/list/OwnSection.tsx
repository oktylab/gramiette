'use client'
import { type ReactElement, useState } from 'react'
import { type Item, itemId, ItemRow, type Items } from '@/components/food'
import { Row, Section } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

// One more than this is shown rather than hidden behind a row as high as itself.
const FIRST = 8

interface OwnSectionProps {
  title: string
  list: Item[]
  items: Items
  /** all of them, however many */
  isWhole: boolean
  /** the recipe that stands open beside the list */
  chosenId: string | null
  onOpen: (item: Item) => void
}

// What can be done with one of them is behind it, so a row only opens it.
export function OwnSection(props: OwnSectionProps): ReactElement | null {
  const { title, list, items, isWhole, chosenId, onOpen } = props
  const { t } = useApp()
  const [isOpen, setOpen] = useState(false)
  if (!list.length) return null
  const shown = isWhole || isOpen || list.length <= FIRST + 1 ? list : list.slice(0, FIRST)
  return (
    <Section title={title}>
      {shown.map((item) => (
        <div key={itemId(item)} className={itemId(item) === chosenId ? 'lib-row lib-chosen' : 'lib-row'}>
          <ItemRow item={item} items={items} onOpen={() => onOpen(item)} />
        </div>
      ))}
      {shown.length < list.length && (
        <Row title={t('library.all', { n: list.length })} chevron onClick={() => setOpen(true)} />
      )}
    </Section>
  )
}

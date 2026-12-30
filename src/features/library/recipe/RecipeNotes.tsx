'use client'
import type { ReactElement } from 'react'
import { Row } from '@/components/ui'

const LINK = /^https?:\/\/[\w.-]+(:\d+)?([/?#]\S*)?$/

export function RecipeNotes({ notes }: { notes: string }): ReactElement {
  const text = notes.trim()
  if (!LINK.test(text)) return <section className="card whitespace-pre-line">{notes}</section>
  return (
    <div className="sect-b">
      <Row icon="link" title={new URL(text).hostname.replace(/^www\./, '')} href={text} chevron />
    </div>
  )
}

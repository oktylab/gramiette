import type { ReactElement } from 'react'
import { Section } from '@/components/ui'
import { ColourStrip } from './ColourStrip'
import { MotionRow } from './MotionRow'
import { TextSizeRow } from './TextSizeRow'
import { ThemeRow } from './ThemeRow'

// How the app looks: its colour, which is seen at once in everything around it, and three plain rows.
export function LookPage(): ReactElement {
  return (
    <>
      <ColourStrip />
      <Section>
        <ThemeRow />
        <TextSizeRow />
        <MotionRow />
      </Section>
    </>
  )
}

import type { ReactElement } from 'react'
import { Section } from '@/components/ui'
import { ColourStrip } from './ColourStrip'
import { MotionRow } from './MotionRow'
import { TextSizeRow } from './TextSizeRow'
import { ThemeRow } from './ThemeRow'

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

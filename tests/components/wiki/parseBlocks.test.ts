import { describe, expect, it } from 'vitest'
import { citedKeys, type Inline } from '@/components/wiki/blocks'
import { parseBlocks } from '@/components/wiki/parseBlocks'

const text = (words: string): Inline => ({ kind: 'text', text: words })

describe('a wiki page', () => {
  it('has headings with an address of their own, in small letters without accents', () => {
    expect(parseBlocks('## Énergie du jour')).toEqual([
      { kind: 'heading', isSmall: false, id: 'energie-du-jour', parts: [text('Énergie du jour')] },
    ])
  })

  it('puts the lines of a paragraph together, up to an empty line or another block', () => {
    expect(parseBlocks('one\ntwo\n\nthree\n- four')).toEqual([
      { kind: 'paragraph', parts: [text('one two')] },
      { kind: 'paragraph', parts: [text('three')] },
      { kind: 'list', ordered: false, items: [[text('four')]] },
    ])
  })

  it('goes on with an item on an indented line', () => {
    expect(parseBlocks('1. one\n   more\n2. two')).toEqual([
      { kind: 'list', ordered: true, items: [[text('one more')], [text('two')]] },
    ])
  })

  it('reads a table, and a bar in a cell as a letter', () => {
    expect(parseBlocks('| a | b |\n|---|---|\n| 1 | 2 \\| 3 |')).toEqual([
      { kind: 'table', head: [[text('a')], [text('b')]], rows: [[[text('1')], [text('2 | 3')]]] },
    ])
  })

  it('reads what stands inside a line', () => {
    expect(parseBlocks('**Eat** `raw` [more](wiki:protein)')).toEqual([
      {
        kind: 'paragraph',
        parts: [
          { kind: 'strong', parts: [text('Eat')] },
          text(' '),
          { kind: 'code', text: 'raw' },
          text(' '),
          { kind: 'link', href: 'wiki:protein', parts: [text('more')] },
        ],
      },
    ])
  })

  it('numbers its studies in the order they are first cited', () => {
    expect(citedKeys(parseBlocks('b [@b; @a]\n\n- **c [@c]**\n- a [@a]'))).toEqual(['b', 'a', 'c'])
  })
})

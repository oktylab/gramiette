import { globSync, readFileSync } from 'node:fs'
import { describe, expect, it as base } from 'vitest'
import { KEPT } from '@/page/wait/outline.const'

/** `asked`: every attribute that a stylesheet picks elements by */
const it = base.extend('asked', () => {
  const styles = globSync('src/**/*.css').map((file) => readFileSync(file, 'utf8'))
  return new Set(styles.flatMap((text) => [...text.matchAll(/\[([a-z][\w-]*)/g)].map(([, name = '']) => name)))
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the stylesheets', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The shape that waits has the attributes in KEPT and no other. A style that asks for something else would make it another
  // size than the real thing: add the attribute there, or pick the element by its class.
  it('asks for nothing that a waiting shape does not have', ({ asked }) => {
    expect([...asked].filter((name) => !KEPT.test(name))).toEqual([])
  })
})

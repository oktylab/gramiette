import { globSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contrast, css, dark, hex, light, lightAuto, painted, token } from '../support/stylesheet'

const root = new URL('../../', import.meta.url)

const ratio = (block: string, name: string, on: string): number => {
  const ground = hex(token(block, on))
  return contrast(painted(token(block, name), ground), ground)
}

describe('greys that carry words', () => {
  it.each([
    ['dark', dark],
    ['light', light],
    ['light (system)', lightAuto],
  ])('--label-2 and --label-dim reach 4.5:1 on page and card in %s', (_, block) => {
    for (const name of ['--label-2', '--label-dim'])
      for (const ground of ['--bg', '--surface'])
        expect(ratio(block, name, ground), `${name} on ${ground}`).toBeGreaterThanOrEqual(4.5)
  })

  it('the two light blocks agree', () => {
    for (const name of ['--label-2', '--label-dim', '--surface-raised', '--raised-line'])
      expect(token(lightAuto, name), name).toBe(token(light, name))
  })

  it('small text rules never use the placeholder grey', () => {
    expect(css).not.toMatch(/font-size: 0\.(6875|75|8125)rem;[^}]*color: var\(--label-3\)/)
  })
})

describe('shared component rules', () => {
  it('has the raised surface', () => {
    for (const name of ['--surface-raised', '--raised-line']) expect(dark).toContain(`${name}:`)
  })

  it('a press can be seen on every surface, in both themes', () => {
    for (const block of [dark, light, lightAuto]) {
      for (const surface of ['--bg', '--surface', '--surface-2', '--surface-3'])
        expect(ratio(block, '--ink', surface), surface).toBeGreaterThanOrEqual(1.2)
      expect(ratio(block, '--ink-on', '--acc'), 'filled').toBeGreaterThanOrEqual(1.2)
    }
  })

  it('only the shared rule says what a press looks like', () => {
    const own = globSync('src/**/*.css', { cwd: root }).filter((file) =>
      readFileSync(new URL(file, root), 'utf8').includes(':active'),
    )
    expect(own).toEqual([])
  })

  it('never transitions everything', () => {
    expect(css).not.toMatch(/transition:\s*all/)
  })
})

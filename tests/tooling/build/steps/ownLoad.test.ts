import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, expect, it as base } from 'vitest'
import { FIRST_LOAD } from '../../../../tooling/build/config/firstLoad'
import { whatGrew } from '../../../../tooling/build/steps/loadReport'
import { ownLoad } from '../../../../tooling/build/steps/ownLoad'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('root', async ({}, { onCleanup }) => {
  const root = mkdtempSync(path.join(tmpdir(), 'gramiette-load-'))
  onCleanup(() => rmSync(root, { recursive: true }))
  const words = (count: number): string => `export const words = ${JSON.stringify('word '.repeat(count))}`
  const files = {
    ...Object.fromEntries(FIRST_LOAD.entries.map((file) => [file, "import './globals.css'"])),
    'tsconfig.json': '{}',
    'src/app/(app)/page.tsx': "import { row } from '../../row'\nconsole.log(row, () => import('../../sheet'))",
    'src/row.ts': "import { words } from './names'\nexport const row = words",
    'src/names.ts': words(400),
    'src/sheet.ts': words(4000),
  }
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true })
    writeFileSync(path.join(root, file), text)
  }
  return root
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('ownLoad', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('weighs what is imported and not what is asked for later', async ({ root }) => {
    const { bytes, parts } = await ownLoad(root)
    expect([...parts.keys()]).toContain('src/names.ts')
    expect([...parts.keys()]).not.toContain('src/sheet.ts')
    expect(bytes).toBeGreaterThan(2000)
    expect(bytes).toBeLessThan(3000)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names what grew and who imports it', async ({ root }) => {
    const own = await ownLoad(root)
    expect(whatGrew(own, { 'src/names.ts': 100 })).toMatch(
      /1\.9 kB src\/names\.ts\n {4}by .*page\.tsx > row\.ts > names\.ts/,
    )
    expect(whatGrew(own, Object.fromEntries(own.parts))).toContain('The largest parts')
  })
})

import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, expect, it as base, vi } from 'vitest'
import { FIRST_LOAD } from '../../../../tooling/build/config/firstLoad'
import { weighPages } from '../../../../tooling/build/steps/pageLoads'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('app', async ({}, { onCleanup }) => {
  const app = mkdtempSync(path.join(tmpdir(), 'gramiette-pages-'))
  onCleanup(() => rmSync(app, { recursive: true }))
  writeFileSync(
    path.join(app, 'index.html'),
    '<script src="/a.js?v=1" async=""></script><script src="/old.js" noModule=""></script>',
  )
  writeFileSync(path.join(app, 'wiki.html'), '<script src="/a.js"></script><script src="/b.js"></script>')
  writeFileSync(path.join(app, 'old.js'), ' '.repeat(FIRST_LOAD.mostPage))
  writeFileSync(path.join(app, 'b.js'), ' '.repeat(FIRST_LOAD.mostPage - FIRST_LOAD.mostStart))
  vi.spyOn(console, 'log').mockReturnValue()
  return app
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('weighPages', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('lets pages at the limit pass, without the script for old browsers', async ({ app }) => {
    writeFileSync(path.join(app, 'a.js'), ' '.repeat(FIRST_LOAD.mostStart))
    await expect(weighPages(app)).resolves.toBeUndefined()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('refuses one byte more', async ({ app }) => {
    writeFileSync(path.join(app, 'a.js'), ' '.repeat(FIRST_LOAD.mostStart + 1))
    await expect(weighPages(app)).rejects.toThrow('for the start')
  })
})

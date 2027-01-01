import { existsSync, mkdirSync, mkdtempSync, rmSync, truncateSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, expect, it as base, vi } from 'vitest'
import { DEV_CACHE } from '../../../../tooling/dev/config/devCache'
import { dropOldCache } from '../../../../tooling/dev/steps/oldCache'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('dev', async ({}, { onCleanup }) => {
  const dev = mkdtempSync(path.join(tmpdir(), 'gramiette-dev-'))
  onCleanup(() => rmSync(dev, { recursive: true, force: true }))
  mkdirSync(path.join(dev, 'cache/turbopack'), { recursive: true })
  writeFileSync(path.join(dev, 'cache/turbopack/0001.sst'), '')
  return dev
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('dropOldCache', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['keeps a cache at the limit', 0, '', true],
    ['throws one over it away', 1, '', false],
    ['leaves it to a server that runs', 1, `{"pid":${process.pid}}`, true],
    ['takes no notice of a server that is gone', 1, '{"pid":4194305}', false],
  ] as const)('%s', ([, over, lock, isKept], { dev }) => {
    vi.spyOn(console, 'log').mockReturnValue()
    truncateSync(path.join(dev, 'cache/turbopack/0001.sst'), DEV_CACHE.mostMegabytes * 1e6 + over)
    writeFileSync(path.join(dev, 'lock'), lock)
    dropOldCache(dev)
    expect(existsSync(dev)).toBe(isKept)
  })
})

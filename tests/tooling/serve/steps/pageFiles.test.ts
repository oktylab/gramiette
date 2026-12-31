import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, expect, it as base } from 'vitest'
import { pageFileOf } from '../../../../tooling/serve/steps/pageFiles'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('app', async ({}, { onCleanup }) => {
  const app = mkdtempSync(path.join(tmpdir(), 'gramiette-app-'))
  onCleanup(() => rmSync(app, { recursive: true }))
  mkdirSync(path.join(app, 'recipes'))
  for (const name of ['index.html', 'add.html', 'recipes/_.html', 'worker.js', '404.html'])
    writeFileSync(path.join(app, name), name)
  return app
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('pageFileOf', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['/', 'index.html', 'text/html; charset=utf-8'],
    ['/add', 'add.html', 'text/html; charset=utf-8'],
    ['/recipes/6f1c', 'recipes/_.html', 'text/html; charset=utf-8'],
    ['/worker.js', 'worker.js', 'text/javascript; charset=utf-8'],
  ] as const)('finds what the app has at %s, as a web server would', ([address, name, type], { app }) => {
    const { status, content, type: said } = pageFileOf(address, app)
    expect([status, String(content), said]).toEqual([200, name, type])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('answers with the page for what is missing, also outside the folder', ({ app }) => {
    expect(pageFileOf('/gone', app)).toMatchObject({ status: 404 })
    expect(pageFileOf('/../../etc/passwd', app)).toMatchObject({ status: 404 })
  })
})

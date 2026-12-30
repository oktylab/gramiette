import { globSync, readFileSync } from 'node:fs'
import { describe, expect } from 'vitest'
import { onFileEngine } from '../../../plugins/fileEngine'
import { drawAll } from '../../../../tooling/look/draw/drawAll'
import { outsideOf } from '../../../plugins/outsideOf'

/** `drawn`: every page with a month of samples; `named`: every place with a name of its own in the code; `words`: what is still written in the shapes */
const it = onFileEngine
  .extend('drawn', { scope: 'file' }, ({ answer }) => drawAll(answer))
  .extend('named', { scope: 'file' }, () => {
    const code = globSync('src/**/*.tsx').map((file) => readFileSync(file, 'utf8'))
    return new Set(
      code.flatMap((text) => [...text.matchAll(/<(?:Waits|Place)[^>]*? name="([^"]+)"/g)].map(([, name]) => name)),
    )
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the app, drawn without a browser', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('draws every page', ({ drawn: { pages } }) => {
    expect(pages.flatMap(({ path, locale, errors }) => errors.map((error) => `${locale} ${path}: ${error}`))).toEqual(
      [],
    )
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // A page that asks for data outside of a place with a name shows the logo alone. Put <Waits name="…"> around that part.
  it('shows the shape of every page while it waits', ({ drawn: { pages } }) => {
    const bare = pages.filter(({ waiting }) => waiting.includes('ghost-first'))
    expect(bare.map(({ path, locale }) => `${locale} ${path}`)).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says on every page which it is before any answer', ({ drawn: { pages } }) => {
    const nameless = pages.filter(({ waiting }) => /<h1[^>]*>(<[^>]*>)*<\/h1>/.test(waiting))
    expect(nameless.map(({ path, locale }) => `${locale} ${path}`)).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // What appears with the answers and stands in no place moves all that is under it. Ask for it with useData inside of one,
  // or put <Later> around what moves nothing.
  it('changes nothing beside the places once the answers are there', ({ drawn: { pages } }) => {
    const other = pages.filter(({ waiting, there }) => outsideOf(waiting) !== outsideOf(there))
    expect(other.map(({ path, locale }) => `${locale} ${path}`)).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Behind an address or a tap that no page has by itself: add it to the moments that are drawn.
  it('knows the shape of every place that has a name', ({ drawn: { looks }, named }) => {
    for (const places of Object.values(looks)) {
      expect([...named].filter((name) => !name || !places[name])).toEqual([])
    }
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves no word in a shape', ({ drawn: { looks } }) => {
    const written = Object.values(looks)
      .flatMap((places) => Object.values(places).flat())
      .flatMap(({ html }) => html.replaceAll(/<[^>]*>/g, ' ').match(/[^\sn0.]+/g) ?? [])
    expect(written).toEqual([])
  })
})

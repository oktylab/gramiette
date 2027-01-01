import dynamic from 'next/dynamic'
import { createElement } from 'react'
import { describe, expect } from 'vitest'
import { profile } from '@/shared/schemas/profile/profile'
import { Drawing } from '../../../../tooling/draw/steps/Drawing'
import { it as withApp } from '../../../plugins/it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = withApp.extend('errorsOf', ({ app }) => async (draw: () => null, ssr: boolean): Promise<string[]> => {
  const { item: user } = await app.ask(profile.get, {})
  const page = createElement(dynamic(() => Promise.resolve(draw), { ssr }))
  return (await new Drawing(user).there(page, { path: '/', params: {} })).errors
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('Drawing', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('names what breaks in a page that comes later, and not what only a phone draws', async ({ errorsOf }) => {
    expect(await errorsOf(() => null, false)).toEqual([])
    const breaks = (): null => {
      throw new Error('Bail out to client-side rendering: these words alone do not hide it')
    }
    expect(await errorsOf(breaks, true)).toEqual([expect.stringContaining('these words alone do not hide it')])
  })
})

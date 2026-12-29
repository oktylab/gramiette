import { describe, expect, it, vi } from 'vitest'
import { applyAccent } from '@/page/app/look/appearance'
import { stubLocalStorage } from '../../../plugins/stubs/localStorage'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('applyAccent, the page', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('carries the accent as an attribute, the first one as none, and the phone remembers it', () => {
    const page = new Map<string, string>()
    const phone = stubLocalStorage()
    const documentElement = {
      setAttribute: (name: string, value: string) => page.set(name, value),
      removeAttribute: (name: string) => page.delete(name),
    }
    vi.stubGlobal('document', { documentElement })

    applyAccent('orchid')
    expect([page.get('data-accent'), phone.get('app-accent')]).toEqual(['orchid', 'orchid'])
    applyAccent('turquoise')
    expect([page.has('data-accent'), phone.get('app-accent')]).toEqual([false, 'ink'])
  })
})

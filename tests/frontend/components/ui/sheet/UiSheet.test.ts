import { QueryClientProvider } from '@tanstack/react-query'
import { createElement as draw, type ReactElement } from 'react'
import { describe, expect, it as base, vi } from 'vitest'
import { UiSheet } from '@/frontend/components/ui/sheet/UiSheet'
import { AppContext } from '@/frontend/hooks/app/useApp'
import { queryClient } from '@/frontend/queries/queryClient'
import { translator } from '@/shared/i18n/language/translator'
import { formatOf } from '../../../../plugins/builders/formats'
import { userOf } from '../../../../plugins/builders/users'
import { stubDom } from '../../../../plugins/stubs/dom'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend(
    'page',
    () =>
      (isOpen: boolean, onClose = vi.fn()): ReactElement =>
        draw(
          AppContext.Provider,
          { value: { user: userOf(), t: translator('en'), fmt: formatOf() } },
          draw('button', { id: 'opener' }, 'Add food'),
          draw(
            QueryClientProvider,
            { client: queryClient },
            draw(UiSheet, { isOpen, title: 'Rice', onClose, children: draw('button', { id: 'last' }, 'Save') }),
          ),
        ),
  )
  .extend('dom', ({ page }) => {
    const dom = stubDom()
    dom.draw(page(false))
    document.getElementById('opener')?.focus()
    return dom
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a sheet for somebody without a finger on the glass', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the focus when it opens and says its title', ({ dom, page }) => {
    dom.draw(page(true))
    const sheet = document.activeElement
    expect(sheet?.getAttribute('role')).toBe('dialog')
    expect(document.getElementById(sheet?.getAttribute('aria-labelledby') ?? '')?.textContent).toBe('Rice')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('gives the focus back to what opened it', ({ dom, page }) => {
    dom.draw(page(true))
    dom.draw(page(false))
    expect(document.activeElement?.id).toBe('opener')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps Tab inside: after the last button comes the first', ({ dom, page }) => {
    dom.draw(page(true))
    document.getElementById('last')?.focus()
    dom.press('Tab')
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Close')
    dom.press('Tab', { shiftKey: true })
    expect(document.activeElement?.id).toBe('last')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('closes on Escape', ({ dom, page }) => {
    const close = vi.fn()
    dom.draw(page(true, close))
    dom.press('Escape')
    expect(close.mock.calls).toEqual([[]])
  })
})

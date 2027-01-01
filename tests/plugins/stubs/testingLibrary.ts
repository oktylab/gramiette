import { Window } from 'happy-dom'
import { vi } from 'vitest'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const window = new Window()
vi.stubGlobal('window', window)
vi.stubGlobal('document', window.document)
const { setTimeout: wait } = globalThis
vi.stubGlobal('setTimeout', (drawsWhatItHeldBack: () => void) => wait(drawsWhatItHeldBack, 0))
const reactDom = await import('react-dom/client')
vi.stubGlobal('setTimeout', wait)
export const library = await import('@testing-library/dom')
const users = await import('@testing-library/user-event')
vi.unstubAllGlobals()
await window.happyDOM.abort()

export const createRoot = reactDom.createRoot

export const userEvent = users.userEvent

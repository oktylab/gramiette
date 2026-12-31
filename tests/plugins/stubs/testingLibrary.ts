import { Window } from 'happy-dom'
import { vi } from 'vitest'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const window = new Window()
vi.stubGlobal('window', window)
vi.stubGlobal('document', window.document)
const reactDom = await import('react-dom/client')
export const library = await import('@testing-library/dom')
const users = await import('@testing-library/user-event')
vi.unstubAllGlobals()
await window.happyDOM.abort()

export const createRoot = reactDom.createRoot

export const userEvent = users.userEvent

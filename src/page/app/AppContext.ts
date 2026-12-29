import { createContext } from 'react'
import type { App } from './useApp'

export const AppContext = createContext<App | null>(null)

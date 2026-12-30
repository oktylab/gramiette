import { createContext, useContext } from 'react'
import type { User } from '@/contracts/profile'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/makeFormat'

export interface App {
  user: User
  setUser: (user: User) => void
  t: T
  fmt: Fmt
}

export const AppContext = createContext<App | null>(null)

export function useApp(): App {
  const app = useContext(AppContext)
  if (!app) throw new Error('useApp outside AppProvider')
  return app
}

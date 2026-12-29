import { useContext } from 'react'
import type { User } from '@/contracts/profile'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/format'
import { AppContext } from './AppContext'

export interface App {
  user: User
  setUser: (user: User) => void
  t: T
  fmt: Fmt
}

export function useApp(): App {
  const app = useContext(AppContext)
  if (!app) throw new Error('useApp outside AppProvider')
  return app
}

import { createContext } from 'react'

// What is on the screen.
export interface Address {
  path: string
  /** without its question mark */
  query: string
}

export const AddressContext = createContext<Address>({ path: '/', query: '' })

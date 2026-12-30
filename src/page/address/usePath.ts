import { createContext, useContext } from 'react'

export interface Address {
  path: string
  query: string
}

export const AddressContext = createContext<Address>({ path: '/', query: '' })

export const usePath = (): string => useContext(AddressContext).path

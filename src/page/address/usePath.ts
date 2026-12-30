import { useContext } from 'react'
import { AddressContext } from './AddressContext'

export const usePath = (): string => useContext(AddressContext).path

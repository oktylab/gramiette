import { useContext, useMemo } from 'react'
import { AddressContext } from './AddressContext'

export function useQuery(): URLSearchParams {
  const { query } = useContext(AddressContext)
  return useMemo(() => new URLSearchParams(query), [query])
}

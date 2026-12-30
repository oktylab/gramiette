import { useContext, useMemo } from 'react'
import { AddressContext } from './usePath'

export function useQuery(): URLSearchParams {
  const { query } = useContext(AddressContext)
  return useMemo(() => new URLSearchParams(query), [query])
}

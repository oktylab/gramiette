'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { shellPhoneJobs } from '@/frontend/features/shell/services/shellPhoneJobs'
import { phoneScale } from '@/frontend/services/phone/PhoneScale'
import { QUERY_OUTDATES } from '@/frontend/config/query/queryOutdates'
import { queryRefresh } from '@/frontend/services/query/queryRefresh'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ShellPhoneJobsProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ShellPhoneJobs(_props: ShellPhoneJobsProps): null {
  const client = useQueryClient()
  useEffect(() => shellPhoneJobs(), [])
  useEffect(() => {
    let leave: (() => void) | null = null
    const begin = async (): Promise<void> => {
      const { shellMapFill } = await import('@/frontend/features/shell/services/shellMapFill')
      leave = shellMapFill(client)
    }
    const later = setTimeout(() => void begin(), 5000)
    return () => {
      clearTimeout(later)
      leave?.()
    }
  }, [client])
  useEffect(() => phoneScale.subscribe(() => void queryRefresh(client, QUERY_OUTDATES.readings)), [client])
  return null
}

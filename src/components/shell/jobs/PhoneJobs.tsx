'use client'
import { useEffect } from 'react'
import { startPhoneJobs } from '@/page/native/phoneJobs'

export function PhoneJobs(): null {
  useEffect(() => startPhoneJobs(), [])
  return null
}

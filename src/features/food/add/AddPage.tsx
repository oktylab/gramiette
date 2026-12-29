'use client'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect } from 'react'
import { addFood } from '@/page/app/add/addFood'
import { localISO } from '@/page/format/days'
import { goHome } from '@/page/gestures/pages/goHome'

// The address that the widget and other apps open: Today, with the sheet on it.
export function AddPage(): null {
  const params = useSearchParams()
  const router = useRouter()
  const [date, meal, words] = [params.get('date'), params.get('meal'), params.get('q') ?? '']

  useEffect(() => {
    addFood.open({ date, meal, words, on: '/' })
    goHome(router, date ?? localISO())
  }, [date, meal, words, router])

  return null
}

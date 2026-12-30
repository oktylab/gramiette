'use client'
import { useEffect } from 'react'
import { addFood } from '@/page/app/add/addFood'
import { localISO } from '@/page/format/days'
import { goHome } from '@/page/gestures/pages/goHome'
import { useQuery } from '@/page/address/useQuery'

// The address that the widget and other apps open: Today, with the sheet on it.
export function AddPage(): null {
  const params = useQuery()
  const [date, meal, words] = [params.get('date'), params.get('meal'), params.get('q') ?? '']

  useEffect(() => {
    addFood.open({ date, meal, words, on: '/' })
    goHome(date ?? localISO())
  }, [date, meal, words])

  return null
}

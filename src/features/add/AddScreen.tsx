'use client'
import { useEffect } from 'react'
import { useQuery } from '@/page/address/useQuery'
import { addFood } from '@/page/app/addFood'
import { localISO } from '@/page/format/days'
import { goHome } from '@/page/gestures/pages/goBack'

export function AddScreen(): null {
  const params = useQuery()
  const [date, meal, words] = [params.get('date'), params.get('meal'), params.get('q') ?? '']

  useEffect(() => {
    addFood.open({ date, meal, words, on: '/' })
    goHome(date ?? localISO())
  }, [date, meal, words])

  return null
}

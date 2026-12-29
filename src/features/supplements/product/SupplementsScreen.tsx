'use client'
import { useRouter, useSearchParams } from 'next/navigation'
import { type ReactElement, useEffect } from 'react'
import { isDay } from '@/domain/days'
import { localISO } from '@/page/format/days'
import { goBack } from '@/page/gestures/goBack'
import { LIST } from '@/features/supplements/listAddress'
import { LoadedProduct } from './LoadedProduct'

// One product, on another day than today when the address says so. Without one this leads to the list in the library.
export function SupplementsScreen(): ReactElement | null {
  const router = useRouter()
  const query = useSearchParams()
  const asked = query.get('date') ?? ''
  const product = query.get('product')
  useEffect(() => {
    if (!product) router.replace(LIST)
  }, [product, router])
  if (!product) return null
  return (
    <LoadedProduct
      key={product}
      id={product}
      date={isDay(asked) ? asked : localISO()}
      isPane={false}
      onGone={() => goBack(router, LIST)}
    />
  )
}

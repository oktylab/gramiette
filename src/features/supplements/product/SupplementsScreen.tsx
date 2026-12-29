'use client'
import { useRouter, useSearchParams } from 'next/navigation'
import type { ReactElement } from 'react'
import { isDay } from '@/domain/days'
import { localISO } from '@/page/format/days'
import { goBack } from '@/page/gestures/goBack'
import { LIST } from '@/features/supplements/listAddress'
import { SupplementList } from '@/features/supplements/list/SupplementList'
import { LoadedProduct } from './LoadedProduct'

// One product, on another day than today when the address says so. Without one, the list of them.
export function SupplementsScreen(): ReactElement {
  const router = useRouter()
  const query = useSearchParams()
  const asked = query.get('date') ?? ''
  const product = query.get('product')
  if (!product) return <SupplementList />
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

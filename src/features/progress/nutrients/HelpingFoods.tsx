'use client'
import { nutrients } from '@/contracts/nutrients'
import type { DriCode } from '@/domain/nutrients'
import { useLater } from '@/page/api/useLater'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { helpingFoods } from './helpingFoods'

export function HelpingFoods({ code }: { code: DriCode }): string {
  const { user } = useApp()
  const data = useLater(nutrients.sources, { query: { nutrient: code, per: '100g', date: localISO() } })
  return (data && helpingFoods(data, user.locale)) || '\u00a0'
}

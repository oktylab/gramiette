'use client'
import { nutrients } from '@/contracts/nutrients'
import type { DriCode } from '@/domain/nutrients'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { helpingFoods } from './helpingFoods'

// The line is there from the start, so that no row moves when its foods arrive.
export function HelpingFoods({ code }: { code: DriCode }): string {
  const { user } = useApp()
  const { data } = useAnswer(nutrients.sources, { query: { nutrient: code, per: '100g', date: localISO() } })
  return (data && helpingFoods(data, user.locale)) || '\u00a0'
}

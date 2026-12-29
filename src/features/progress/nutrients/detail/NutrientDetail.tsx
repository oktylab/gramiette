'use client'
import type { ReactElement } from 'react'
import { ErrorBox, Row, Skeleton } from '@/components/ui'
import { addDays } from '@/domain/days'
import type { DriCode } from '@/domain/nutrients'
import { nutrientAmount } from '@/features/progress/nutrientAmount'
import { useNutrients } from '@/features/progress/data/useNutrients'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { AverageCard } from './AverageCard'
import { nutrientArticle } from './nutrientArticle'
import { NutrientFoods } from './NutrientFoods'

interface NutrientDetailProps {
  code: DriCode
  /** a page of its own, in two columns */
  columns?: boolean
  /** heads the first card, beside a list that has no headings to line up with */
  name?: string
}

export function NutrientDetail({ code, columns, name }: NutrientDetailProps): ReactElement {
  const { t, fmt } = useApp()
  const yesterday = addDays(localISO(), -1)
  const { data, error, reload } = useNutrients(addDays(yesterday, -29), yesterday)
  const item = data?.items.find((one) => one.code === code)
  return (
    <div className={columns ? 'cols even' : 'grid min-w-0 grid-cols-1 gap-7'}>
      <div className={columns ? 'col' : 'grid min-w-0 grid-cols-1 gap-4'}>
        {error && <ErrorBox error={error} onRetry={() => void reload()} t={t} stale={!!data} />}
        {!data && !error && <Skeleton height={260} />}
        <AverageCard code={code} item={item} name={name} />
        <div className="sect-b">
          {item?.ul && <Row title={t('progress.nutr.ul')} value={nutrientAmount(item.ul, item.unit, fmt)} />}
          <Row title={t('progress.nutr.wiki')} href={`/wiki/${nutrientArticle(code)}`} chevron />
        </div>
      </div>
      <div className={'grid min-w-0 grid-cols-1 gap-7 empty:hidden' + (columns ? ' under' : '')}>
        {/* one with a ceiling has no list of foods to eat more of */}
        {item && !item.limit && <NutrientFoods code={code} />}
      </div>
    </div>
  )
}

import type { ReactElement } from 'react'
import { Row } from '@/components/ui'
import type { NutrientItem } from '@/contracts/nutrients'
import type { DriCode } from '@/domain/nutrients'
import { nutrientAmount } from '@/features/progress/amounts/amountColumns'
import { useApp } from '@/page/app/useApp'
import { nutrientArticle } from './doubtText'

export function NutrientFacts({ code, item }: { code: DriCode; item: NutrientItem | undefined }): ReactElement {
  const { t, fmt } = useApp()
  return (
    <div className="sect-b">
      {item?.ul && <Row title={t('progress.nutr.ul')} value={nutrientAmount(item.ul, item.unit, fmt)} />}
      <Row title={t('progress.nutr.wiki')} href={`/wiki/${nutrientArticle(code)}`} chevron />
    </div>
  )
}

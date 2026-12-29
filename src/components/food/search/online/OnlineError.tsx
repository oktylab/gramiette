import type { ReactElement } from 'react'
import { Row } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { errorText } from '@/page/format/errorText'
import type { FoodSearch } from '@/components/food/search/useFoodSearch'

export function OnlineError({ online: { error, retry } }: Pick<FoodSearch, 'online'>): ReactElement | null {
  const { t, user } = useApp()
  if (!error) return null
  return (
    <div className="sect-b ferr">
      <Row icon="cloudSlash" title={errorText(error, t, user.locale)}>
        <button type="button" className="btn xs" onClick={retry}>
          {t('food.retry')}
        </button>
      </Row>
    </div>
  )
}

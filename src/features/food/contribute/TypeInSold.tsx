'use client'
import { type ReactElement, useState } from 'react'
import { ErrorBox, Sheet, Skeleton } from '@/components/ui'
import { type Food, foods } from '@/contracts/foods'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { FoodEditor } from './FoodEditor'
import { draftAsSold } from './foodDraft'
import { EDITOR_HEIGHT } from './ContributeScreen.const'

interface TypeInSoldProps {
  /** the food whose label states only the finished product */
  foodId: string
  onMade: (food: Food) => void
}

// The values of the powder, typed in over the list or the recipe that is being written.
export function TypeInSold({ foodId, onMade }: TypeInSoldProps): ReactElement {
  const { t, user } = useApp()
  const [isOpen, setOpen] = useState(false)
  const { data, error, reload } = useAnswer(foods.get, isOpen ? { params: { id: foodId } } : null)
  return (
    <>
      <button type="button" className="btn sm" onClick={() => setOpen(true)}>
        {t('food.weigh.type')}
      </button>
      <Sheet open={isOpen} onClose={() => setOpen(false)} title={t('food.create')} full>
        {error && <ErrorBox error={error} onRetry={() => void reload()} t={t} />}
        {!data && !error && <Skeleton height={EDITOR_HEIGHT} />}
        {data && (
          <FoodEditor
            first={draftAsSold(data.food, user.energyUnit === 'kj')}
            purpose={{ editId: null, copyOf: foodId }}
            onMade={(food) => {
              setOpen(false)
              onMade(food)
            }}
          />
        )}
      </Sheet>
    </>
  )
}

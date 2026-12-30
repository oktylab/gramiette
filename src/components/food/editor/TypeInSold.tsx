'use client'
import { type ReactElement, useState } from 'react'
import { Sheet } from '@/components/ui'
import type { Food } from '@/contracts/foods'
import { useApp } from '@/page/app/useApp'
import { PowderEditor } from './PowderEditor'

interface TypeInSoldProps {
  foodId: string
  onMade: (food: Food) => void
}

export function TypeInSold({ foodId, onMade }: TypeInSoldProps): ReactElement {
  const { t } = useApp()
  const [isOpen, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="btn sm" onClick={() => setOpen(true)}>
        {t('food.weigh.type')}
      </button>
      <Sheet open={isOpen} onClose={() => setOpen(false)} title={t('food.create')} full>
        <PowderEditor
          foodId={foodId}
          onMade={(food) => {
            setOpen(false)
            onMade(food)
          }}
        />
      </Sheet>
    </>
  )
}

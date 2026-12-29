import type { ReactElement } from 'react'
import { Row } from '@/components/ui'
import { barcodes } from '@/contracts/barcodes'
import type { Food } from '@/contracts/foods'
import { ask } from '@/page/api/ask'
import { useSave } from '@/page/api/useSave'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'

// Looks a typed barcode up, instead of searching the names for it.
export function CodeRow({ code, onFood }: { code: string; onFood: (food: Food) => void }): ReactElement {
  const { t } = useApp()
  const { saving: isBusy, save } = useSave()

  async function find(): Promise<void> {
    const answer = await ask(barcodes.get, { params: { code }, query: {} })
    if (answer.status === 'found') onFood(answer.food)
    else toast(t('food.notInDatabase'), { bad: true })
  }

  return (
    <div className="sect-b">
      <Row
        icon="barcode"
        title={<span className="num">{code}</span>}
        value={isBusy ? t('food.reading') : undefined}
        chevron
        onClick={isBusy ? undefined : () => void save(find)}
      />
    </div>
  )
}

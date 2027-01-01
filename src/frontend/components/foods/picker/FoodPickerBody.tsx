import { type ReactElement, useState } from 'react'
import { FoodWebScanner } from '@/frontend/components/foods/scanner/FoodWebScanner'
import { FoodSearchResults } from '@/frontend/components/foods/search/FoodSearchResults'
import { UiLater, UiSearchField } from '@/frontend/components/ui'
import { useFoodSearch } from '@/frontend/hooks/foods/search/useFoodSearch'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodCamera } from '@/frontend/hooks/foods/picture/useFoodCamera'
import { useFoodScan } from '@/frontend/hooks/foods/picture/useFoodScan'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { hasPlugin } from '@/frontend/services/phone/phoneBridge'
import { useFoodItems } from '@/frontend/hooks/foods/item/useFoodItems'
import type { FoodPicking } from '@/frontend/schemas/foods/foodPicking'
import type { FoodRowActs } from '@/frontend/schemas/foods/foodRow'
import type { FoodItem } from '@/frontend/utils/foods/foodItem'
import { FoodLastEaten } from './FoodLastEaten'
import { FoodScanButton } from './FoodScanButton'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodPickerBodyProps extends FoodPicking {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodPickerBody(props: FoodPickerBodyProps): ReactElement {
  const { initialQuery = '', onPick, onAdd, chosen, without, canScan } = props
  const { t } = useApp()
  const found = useFoodSearch(initialQuery)
  const items = useFoodItems()
  const [isScanning, setIsScanning] = useState(false)
  const take = useFoodCamera(false)
  const scan = useFoodScan((food) => {
    setIsScanning(false)
    onPick(food)
  })
  const search = { ...found, items: found.items.filter(({ id }) => id !== without) }

  async function scanOne(): Promise<void> {
    if (!hasPlugin('BarcodeScanner')) return setIsScanning(!isScanning)
    const scanned = await take()
    if (scanned === 'denied') noticeToasts.show(t('food.camera.denied'), { bad: true })
    else if (scanned && scanned !== 'type') await scan.find(scanned.code, scanned.format)
  }

  const rowOf = (item: FoodItem): FoodRowActs => ({
    onOpen: () => onPick(item),
    ...(onAdd && { onAdd: () => onAdd(item, items.facts(item).portion), isIn: chosen?.has(item.id) ?? false }),
  })
  return (
    <>
      <UiSearchField
        look="sheet"
        hasFocus={!onAdd}
        value={search.q}
        onChange={(words) => {
          setIsScanning(false)
          search.setQ(words)
        }}
        tool={canScan && <FoodScanButton isScanning={isScanning} onClick={() => void scanOne()} />}
      />
      {isScanning && (
        <FoodWebScanner
          look="sheet"
          onDetected={(code, format) => void scan.find(code, format)}
          isPaused={false}
          rearm={scan.rearm}
        />
      )}
      {!isScanning && !search.isActive && (
        <UiLater>
          <FoodLastEaten items={items} row={rowOf} />
        </UiLater>
      )}
      {!isScanning && search.isActive && <FoodSearchResults search={search} items={items} row={rowOf} />}
    </>
  )
}

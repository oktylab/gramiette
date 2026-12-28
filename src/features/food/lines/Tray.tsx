'use client'
import { type ReactElement, useState } from 'react'
import { LeastText, type Where } from '@/components/food'
import { Icon, Sheet } from '@/components/ui'
import { useLogTo } from '@/features/food/useLogTo'
import { WherePills } from '@/features/food/WherePills'
import { useApp } from '@/page/app/useApp'
import { isReady } from './line'
import { lineCalls } from './lineCall'
import { LineList } from './LineList'
import { linesEnergy } from './linesText'
import { LinesTotal } from './LinesTotal'
import type { Lines } from './useLines'

interface TrayProps {
  list: Lines
  at: Where
  /** given where nothing else on the screen says where it goes */
  onAt?: (at: Where) => void
  /** cancelled or logged */
  onDone: () => void
}

// The bar under a list of chosen foods. A tap on the sum opens the list to change amounts.
export function Tray({ list, at, onAt, onDone }: TrayProps): ReactElement {
  const { t, fmt } = useApp()
  const { isBusy, log } = useLogTo(at)
  const [isOpen, setOpen] = useState(false)
  const { lines } = list
  const ready = lines.filter(isReady)
  const count = t(lines.length === 1 ? 'food.oneFood' : 'food.nFoods', { n: lines.length })
  const sum = linesEnergy(ready, fmt)

  async function add(): Promise<void> {
    if (!(await log(lineCalls(ready, at), count))) return
    setOpen(false)
    onDone()
  }

  const button = (
    <button type="button" className="btn primary sm" disabled={isBusy || !ready.length} onClick={() => void add()}>
      {t('food.logN', { n: ready.length })}
    </button>
  )
  return (
    <>
      <div className="ftray">
        <button type="button" className="iconbtn bare" aria-label={t('food.cancel')} onClick={onDone}>
          <Icon name="xmark" />
        </button>
        <button type="button" className="ftray-m" disabled={!lines.length} onClick={() => setOpen(true)}>
          <span className="truncate">{count}</span>
          {lines.length > 0 && (
            <span className="small muted num">
              <LeastText {...sum} />
            </span>
          )}
        </button>
        {button}
      </div>
      <Sheet open={isOpen && lines.length > 0} onClose={() => setOpen(false)} title={count}>
        <div className="fform">
          {onAt && <WherePills at={at} onChange={onAt} />}
          <LineList list={list} date={at.date} />
          <div className="sheet-foot items-center">
            <LinesTotal lines={ready} />
            {button}
          </div>
        </div>
      </Sheet>
    </>
  )
}

import { type ReactElement, useLayoutEffect, useRef } from 'react'
import type { FineKey } from '@/config/mapFine'
import { useApp } from '@/page/app/useApp'
import { haptic } from '@/page/native/haptics'
import { offMiddle } from './offMiddle'

interface FineNamesProps {
  keys: FineKey[]
  chosen: FineKey
  onChoose: (key: FineKey) => void
}

// What is in a group, side by side, with the chosen one under the needle: swiped there or tapped.
export function FineNames({ keys, chosen, onChoose }: FineNamesProps): ReactElement {
  const { t } = useApp()
  const strip = useRef<HTMLDivElement>(null)
  // where it stood when the group was opened
  const first = useRef(chosen)
  useLayoutEffect(() => {
    const one = strip.current?.children[keys.indexOf(first.current)]
    if (strip.current && one) strip.current.scrollLeft += offMiddle(strip.current, one)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only once: from then on the finger moves it
  }, [])

  function rest(): void {
    const { current } = strip
    if (!current) return
    const off = [...current.children].map((one) => Math.abs(offMiddle(current, one)))
    const key = keys[off.indexOf(Math.min(...off))]
    if (!key || key === chosen) return
    haptic('step')
    onChoose(key)
  }
  return (
    <div ref={strip} className="fine-names" onScrollEnd={rest}>
      {keys.map((key) => (
        <button
          key={key}
          type="button"
          aria-pressed={key === chosen}
          onClick={({ currentTarget }) => {
            // it is chosen once it has arrived under the needle, like one that was swiped there
            const { current } = strip
            current?.scrollBy({ left: offMiddle(current, currentTarget), behavior: 'smooth' })
          }}
        >
          {t(`act.map.fine.${key}`)}
        </button>
      ))}
    </div>
  )
}

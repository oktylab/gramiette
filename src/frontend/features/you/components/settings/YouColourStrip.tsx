import { type ReactElement, useLayoutEffect, useRef, useState } from 'react'
import { ACCENT_IDS, type AccentId } from '@/shared/enums/accents'
import { clamp } from '@/shared/utils/numbers'
import { applyAccent, accentId } from '@/frontend/services/look/lookAppearance'
import { YOU_LOOK } from '@/frontend/features/you/config/youLook'
import { YouColourSwatch } from './YouColourSwatch'
import { useApp } from '@/frontend/hooks/app/useApp'
import { phoneHaptics } from '@/frontend/services/phone/PhoneHaptics'
import { useProfileChange } from '@/frontend/hooks/useProfileChange'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouColourStripProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouColourStrip(_props: YouColourStripProps): ReactElement {
  const { t, user } = useApp()
  const { mutate: save } = useProfileChange()
  const { hueWidthPx } = YOU_LOOK
  const strip = useRef<HTMLDivElement>(null)
  const stored = accentId(user.settings.accent)
  const [passing, setPassing] = useState<AccentId | null>(null)
  const chosen = passing ?? stored

  useLayoutEffect(() => {
    if (strip.current && !passing) strip.current.scrollLeft = ACCENT_IDS.indexOf(stored) * hueWidthPx
  }, [stored, passing, hueWidthPx])

  function move(): void {
    const at = clamp(Math.round((strip.current?.scrollLeft ?? 0) / hueWidthPx), 0, ACCENT_IDS.length - 1)
    const accent = accentId(ACCENT_IDS[at])
    if (accent === chosen) return
    phoneHaptics.feel('step')
    applyAccent(accent)
    setPassing(accent)
  }
  function besideOf(place: number): 'start' | 'end' | undefined {
    const away = place - ACCENT_IDS.indexOf(chosen)
    if (away === -1) return 'start'
    return away === 1 ? 'end' : undefined
  }
  function rest(): void {
    if (!passing || passing === stored) return setPassing(null)
    const arrived = (): void => setPassing((now) => (now === passing ? null : now))
    save({ settings: { accent: passing } }, { onSettled: arrived })
  }

  return (
    <section id="accent" className="-mx-edge grid gap-14 pt-14">
      <output className="text-center text-28 font-700 tracking-20 text-accent-text" aria-live="polite">
        {t(`you.accent.${chosen}`)}
      </output>
      <div
        ref={strip}
        className="no-scrollbar flex h-84 touch-pan-x snap-x snap-mandatory items-center overflow-x-auto overflow-y-hidden overscroll-contain px-[calc(50%-var(--wide)/2)]"
        style={{ '--wide': `${hueWidthPx}px` }}
        role="radiogroup"
        aria-label={t('you.accent')}
        data-noswipe
        onScroll={move}
        onScrollEnd={rest}
      >
        {ACCENT_IDS.map((id, i) => (
          <YouColourSwatch
            key={id}
            colour={id}
            isChosen={id === chosen}
            beside={besideOf(i)}
            onPick={() => strip.current?.scrollTo({ left: i * hueWidthPx, behavior: 'smooth' })}
          />
        ))}
      </div>
    </section>
  )
}

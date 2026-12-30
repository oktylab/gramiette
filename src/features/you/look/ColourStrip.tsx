'use client'
import { type ReactElement, useLayoutEffect, useRef, useState } from 'react'
import { ACCENT_IDS, accentId } from '@/config/accent'
import { clamp } from '@/domain/numbers'
import { applyAccent } from '@/page/app/look/appearance'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { useApp } from '@/page/app/useApp'
import { haptic } from '@/page/native/haptics'
import { APART } from './ColourStrip.const'

// The colours in a row, moved with a finger like a ruler. The one in the middle is the colour of the app at once.
export function ColourStrip(): ReactElement {
  const { t, user } = useApp()
  const save = usePrefs()
  const strip = useRef<HTMLDivElement>(null)
  const [chosen, setChosen] = useState(() => accentId(user.settings.accent))
  const [first] = useState(() => ACCENT_IDS.indexOf(chosen))

  useLayoutEffect(() => {
    if (strip.current) strip.current.scrollLeft = first * APART
  }, [first])

  function move(): void {
    const at = clamp(Math.round((strip.current?.scrollLeft ?? 0) / APART), 0, ACCENT_IDS.length - 1)
    const accent = accentId(ACCENT_IDS[at])
    if (accent === chosen) return
    haptic('step')
    applyAccent(accent)
    setChosen(accent)
  }
  function rest(): void {
    if (chosen !== accentId(user.settings.accent)) void save({ settings: { accent: chosen } })
  }

  return (
    <section id="accent" className="hues">
      <output className="hues-n" aria-live="polite">
        {t(`you.accent.${chosen}`)}
      </output>
      <div
        ref={strip}
        className="hues-s"
        role="radiogroup"
        aria-label={t('you.accent')}
        data-noswipe
        onScroll={move}
        onScrollEnd={rest}
      >
        {ACCENT_IDS.map((id, i) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={id === chosen}
            aria-label={t(`you.accent.${id}`)}
            data-accent={id}
            onClick={() => strip.current?.scrollTo({ left: i * APART, behavior: 'smooth' })}
          />
        ))}
      </div>
    </section>
  )
}

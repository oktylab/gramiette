// Origin: openGym, AGPL-3.0. Text size and motion (its lib/display-prefs.js).
import { z } from 'zod'
import { StoredValue } from '@/page/storage/StoredValue'
import { lessMotion } from './LessMotion'
import { type Browser, TEXT_ORDER, textScaleFor } from './textSize'

// Anything unknown falls back to following the phone.
export const DISPLAY = z
  .object({ text: z.enum(TEXT_ORDER).catch('default'), motion: z.enum(['system', 'less']).catch('system') })
  .catch({ text: 'default', motion: 'system' })
export type Display = z.infer<typeof DISPLAY>

// Kept on the phone and not in the diary.
export const display = new StoredValue('app-display', DISPLAY)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function applyDisplay({ text, motion }: Display, browser: Browser = window): void {
  lessMotion.set(motion === 'less', browser)
  const { style } = browser.document.documentElement
  const scale = textScaleFor(text, browser)
  if (scale === 1) style.removeProperty('font-size')
  else style.fontSize = `${Math.round(scale * 100)}%`
  // for the few things that size themselves in px (the charts)
  style.setProperty('--text-k', String(scale))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function changeDisplay(part: Partial<Display>): void {
  display.change(part)
  applyDisplay(display.get())
}

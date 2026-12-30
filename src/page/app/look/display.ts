import { z } from 'zod'
import { StoredValue } from '@/page/storage/StoredValue'
import { lessMotion } from './LessMotion'
import { type Browser, TEXT_ORDER, textScaleFor } from './textSize'

export const DISPLAY = z
  .object({ text: z.enum(TEXT_ORDER).catch('default'), motion: z.enum(['system', 'less']).catch('system') })
  .catch({ text: 'default', motion: 'system' })

export type Display = z.infer<typeof DISPLAY>

export const display = new StoredValue('app-display', DISPLAY)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function applyDisplay({ text, motion }: Display, browser: Browser = window): void {
  lessMotion.set(motion === 'less', browser)
  const { style } = browser.document.documentElement
  const scale = textScaleFor(text, browser)
  if (scale === 1) style.removeProperty('font-size')
  else style.fontSize = `${Math.round(scale * 100)}%`
  style.setProperty('--text-k', String(scale))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function changeDisplay(part: Partial<Display>): void {
  display.change(part)
  applyDisplay(display.get())
}

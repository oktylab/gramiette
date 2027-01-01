import type { LookDisplay } from '@/frontend/schemas/lookDisplay'
import { storageValues } from '@/frontend/services/storage/StorageValues'
import { lookLessMotion } from './LookLessMotion'
import { type LookBrowser, textScaleFor } from './lookTextSize'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function applyDisplay({ text, motion }: LookDisplay, browser: LookBrowser = window): void {
  lookLessMotion.set(motion === 'less', browser)
  const { style } = browser.document.documentElement
  const scale = textScaleFor(text, browser)
  if (scale === 1) style.removeProperty('font-size')
  else style.fontSize = `${Math.round(scale * 100)}%`
  style.setProperty('--text-k', String(scale))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function changeDisplay(part: Partial<LookDisplay>): void {
  storageValues.display.change(part)
  applyDisplay(storageValues.display.get())
}

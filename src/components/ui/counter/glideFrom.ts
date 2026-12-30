import { reducedMotion } from '@/page/app/look/LessMotion'
import { GLIDE_MS, HALF } from './glideFrom.const'

// A number in the middle that got longer or shorter goes to its new place from the old one. `figures`: how many fewer it has.
export function glideFrom(box: HTMLElement, figures: number): void {
  if (reducedMotion() || getComputedStyle(box).justifySelf !== 'center') return
  box.animate([{ transform: `translateX(${figures * HALF}ch)` }, { transform: 'none' }], {
    duration: GLIDE_MS,
    easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
  })
}

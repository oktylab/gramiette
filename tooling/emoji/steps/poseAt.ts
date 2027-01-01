import { Fault } from '../../system/tools/Fault'
import { EMOJI_STYLES, EMOJI_TEXT } from '../config/emojiText'
import type { Moment, Movement, Styles } from '../readers/emojiStyles'
import { mixedTone } from './tone'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function poseAt(share: number, { moments, curve }: Movement): Styles {
  const moved = new Set(moments.flatMap(({ styles }) => Object.keys(styles)))
  moved.delete(EMOJI_STYLES.curve)
  return Object.fromEntries([...moved].map((name) => [name, valueAt(share, name, moments, curve)]))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function valueAt(share: number, name: string, moments: Moment[], usual: string): string {
  const own = moments.filter(({ styles }) => name in styles)
  const next = own.findIndex(({ at }) => at > share)
  const from = own[next - 1] ?? own.at(next < 0 ? -1 : 0)
  const to = own[next] ?? from
  if (!from || !to) return ''
  const [start = '', end = ''] = [from.styles[name], to.styles[name]]
  if (from === to || start === end) return start
  const gone = eased(from.styles[EMOJI_STYLES.curve] ?? usual, (share - from.at) / (to.at - from.at))
  return EMOJI_STYLES.coloured.some((one) => one === name) ? mixedTone(start, end, gone) : between(start, end, gone)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function eased(curve: string, share: number): number {
  if (curve === 'linear') return share
  if (curve === 'steps(1, end)') return 0
  const [ax, ay, bx, by] = [...curve.matchAll(EMOJI_TEXT.number)].map(Number)
  if (
    !curve.startsWith('cubic-bezier(') ||
    ax === undefined ||
    ay === undefined ||
    bx === undefined ||
    by === undefined
  )
    throw new Fault(`No emoji may move by ${curve}.`, 'Take linear, cubic-bezier() or steps(1, end).')
  const on = (one: number, other: number, t: number): number =>
    3 * one * t * (1 - t) ** 2 + 3 * other * t ** 2 * (1 - t) + t ** 3
  let [low, high] = [0, 1]
  while (high - low > 1e-6) {
    const middle = (low + high) / 2
    if (on(ax, bx, middle) < share) low = middle
    else high = middle
  }
  return on(ay, by, low)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function between(from: string, to: string, share: number): string {
  const ends = [...to.matchAll(EMOJI_TEXT.number)].map(Number)
  if (ends.length !== [...from.matchAll(EMOJI_TEXT.number)].length)
    throw new Fault(`An emoji goes from ${from} to ${to}, which are not alike.`, 'Draw both with the same steps.')
  let at = 0
  return from.replace(EMOJI_TEXT.number, (start, place: number) => {
    const end = ends[at++] ?? 0
    const now = Math.round((Number(start) + (end - Number(start)) * share) * 1000) / 1000
    return /[\d.]/.test(from.charAt(place - 1)) && now >= 0 ? ` ${now}` : `${now}`
  })
}

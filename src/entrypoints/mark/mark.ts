import { MARK_MOVES, type MarkMove } from '@/config/markMoves'
import { MOVES } from './moves/moves'
import { Picture } from './Picture'
import { DT } from './mark.const'

interface Begin {
  canvas: OffscreenCanvas
  /** red, green and blue, 0 to 1 */
  ink: number[]
  /** left out, one by chance */
  move?: MarkMove | undefined
}

// Seconds: a phone that was busy for longer goes on where it was.
const LONGEST = 0.034

// The mark that moves while somebody waits: one move, round after round. In a worker of its own, it goes on while the page
// is busy.
self.addEventListener('message', ({ data: { canvas, ink, move } }: MessageEvent<Begin>) => {
  const picture = new Picture(canvas, ink)
  const { seconds, make } = MOVES[move ?? MARK_MOVES[Math.floor(Math.random() * MARK_MOVES.length)] ?? 'whip']
  const mark = make()
  let before: number | null = null
  let [run, done] = [0, 0]

  function draw(now: number): void {
    if (before === null) self.postMessage('drawn')
    else run += Math.min(LONGEST, (now - before) / 1000)
    before = now
    for (; done < run; done += DT) mark.step(done % seconds, Math.floor(done / seconds))
    picture.draw(mark.lines(), mark.goo)
    requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
})

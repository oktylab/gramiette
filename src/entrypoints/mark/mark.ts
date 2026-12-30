import { MARK_MOVES, type MarkMove } from '@/config/mark'
import { MOVES } from '@/entrypoints/mark/moves/moves'
import { Picture } from './Picture'
import { DT } from './drawing'

interface Begin {
  canvas: OffscreenCanvas
  ink: number[]
  move?: MarkMove | undefined
}

const LONGEST = 0.034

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

import { MARK_DIAL, type MarkMoveName } from '@/frontend/config/mark/markMotion'
import { MarkPicture } from './MarkPicture'
import { markMoves } from './markMoves'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Begin {
  canvas: OffscreenCanvas
  ink: number[]
  move?: MarkMoveName
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
self.addEventListener('message', ({ data: { canvas, ink, move } }: MessageEvent<Begin>) => {
  const picture = new MarkPicture(canvas, ink)
  const all = markMoves()
  const kinds = Object.values(all)
  const make = move ? all[move] : (kinds[Math.floor(Math.random() * kinds.length)] ?? all.whip)
  const mark = make()
  let before: number | null = null
  let [run, done] = [0, 0]

  function draw(now: number): void {
    if (before === null) self.postMessage('drawn')
    else run += Math.min(MARK_DIAL.longestFrameS, (now - before) / 1000)
    before = now
    for (; done < run; done += MARK_DIAL.stepS) mark.step(done % mark.seconds, Math.floor(done / mark.seconds))
    picture.draw(mark.lines(), mark.goo)
    requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
})

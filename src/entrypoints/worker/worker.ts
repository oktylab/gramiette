import type { FromWorker, ToWorker } from '@/core/protocol'
import { Engine } from './Engine'

const post = (message: FromWorker, transfer: Transferable[] = []): void => {
  self.postMessage(message, { transfer })
}

const engine = new Engine(
  (step, done) => post({ type: 'boot', step, done }),
  (done) => post({ type: 'packing', done }),
)

self.addEventListener('message', ({ data }: MessageEvent<ToWorker>) => {
  if (data.type === 'abort') {
    engine.abort(data.id)
    return
  }
  void engine.answer(data.req).then((res) => {
    post({ type: 'response', res }, res.body ? [res.body] : [])
  })
})

void engine.bootFailure().then((failure) => {
  if (failure) post({ type: 'boot-error', ...failure })
})

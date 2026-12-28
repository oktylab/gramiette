import { expect, it } from 'vitest'
import { CatalogueQueue } from '@/clients/CatalogueQueue'

const nextTurn = (): Promise<void> => new Promise((done) => setTimeout(done))

it('starts the second work when the first has ended, also when the first fails', async () => {
  const queue = new CatalogueQueue()
  const seen: string[] = []
  const { promise: failure, reject } = Promise.withResolvers<never>()
  const first = queue.inTurn(() => {
    seen.push('first')
    return failure
  })
  const second = queue.inTurn(() => Promise.resolve(seen.push('second')))

  await nextTurn()
  expect(seen).toEqual(['first'])

  reject(new Error('no connection'))
  await expect(first).rejects.toThrow('no connection')
  expect(await second).toBe(2)
  expect(seen).toEqual(['first', 'second'])
})

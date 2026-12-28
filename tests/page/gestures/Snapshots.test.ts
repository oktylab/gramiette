import { expect, it } from 'vitest'
import { Snapshots } from '@/page/gestures/Snapshots'

it('keeps the most recent copies only, one for each path', () => {
  const copies = new Snapshots(2)
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- it only holds the element
  const node = {} as HTMLElement
  copies.set({ path: '/a', node, y: 1 })
  copies.set({ path: '/b', node, y: 2 })
  copies.set({ path: '/a', node, y: 3 })
  copies.set({ path: '/c', node, y: 4 })
  expect(copies.size).toBe(2)
  expect(copies.get('/b')).toBeUndefined()
  expect(copies.get('/a')?.y).toBe(3)
})

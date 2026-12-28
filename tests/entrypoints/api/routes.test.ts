import { expect, it } from 'vitest'
import { Done, DONE } from '@/contracts/common'
import { endpoint } from '@/core/endpoint'
import { file } from '@/entrypoints/api/http'
import { routes } from '@/entrypoints/api/routes'

const things = {
  save: endpoint({ method: 'PUT', path: '/api/v1/things', answer: Done, errors: [] }),
  download: endpoint({ method: 'GET', path: '/api/v1/things', answer: 'file', errors: [] }),
}
const save = (): Promise<typeof DONE> => Promise.resolve(DONE)
const download = (): Promise<Response> => Promise.resolve(file('a', 'text/plain', 'a.txt'))

it('a handler answers what its endpoint says: a whole response for a file, and only there', () => {
  expect(Object.keys(routes(things, { save, download }).handlers)).toEqual(['save', 'download'])
  // @ts-expect-error -- a file has to be a response
  routes(things, { save, download: save })
  // @ts-expect-error -- everything else must not be one
  routes(things, { save: download, download })
})

import { DONE } from '@/contracts/common'
import { supplements } from '@/contracts/supplements'
import { OwnSupplementService } from '@/services/supplements/OwnSupplementService'
import { SupplementService } from '@/services/supplements/SupplementService'
import { routes } from './routes'

export default routes(supplements, {
  list: ({ scope, user, query }) => scope.use(SupplementService).list(user.id, query),

  compounds: async ({ scope }) => ({ items: scope.use(SupplementService).compounds() }),

  byBarcode: async ({ scope, user, params }) => ({
    status: 'found' as const,
    supplement: await scope.use(SupplementService).byBarcode(user.id, params.code),
  }),

  get: async ({ scope, user, params }) => ({
    supplement: await scope.use(SupplementService).get(user.id, params.id),
  }),

  save: async ({ scope, user, body }) => ({
    supplement: await scope.use(OwnSupplementService).save(user.id, body),
  }),

  update: async ({ scope, user, params, body }) => ({
    supplement: await scope.use(OwnSupplementService).update(user.id, params.id, body),
  }),

  remove: async ({ scope, user, params }) => ({
    ...DONE,
    undo: await scope.use(OwnSupplementService).remove(user.id, params.id),
  }),

  restore: async ({ scope, user, body }) => {
    await scope.use(OwnSupplementService).restore(user.id, body)
    return DONE
  },
})

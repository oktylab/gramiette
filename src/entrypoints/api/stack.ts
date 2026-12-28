import { DONE } from '@/contracts/common'
import { stack } from '@/contracts/stack'
import { StackService } from '@/services/supplements/StackService'
import { routes } from './routes'

export default routes(stack, {
  list: async ({ scope, user, query }) => ({
    items: await scope.use(StackService).list(user.id, query.date),
  }),

  save: async ({ scope, user, body }) => ({
    item: await scope.use(StackService).save(user, body),
  }),

  update: async ({ scope, user, params, body }) => ({
    item: await scope.use(StackService).update(user, params.id, body),
  }),

  remove: async ({ scope, user, params }) => {
    await scope.use(StackService).remove(user.id, params.id)
    return DONE
  },

  restore: async ({ scope, user, body }) => {
    await scope.use(StackService).restore(user.id, body)
    return DONE
  },
})

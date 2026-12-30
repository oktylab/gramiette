import { reminders } from '@/contracts/reminders'
import { routes } from '@/entrypoints/api/routeGroup'
import { ReminderService } from '@/services/days/ReminderService'

export default routes(reminders, {
  list: async ({ scope, user }) => ({
    items: await scope.use(ReminderService).plan(user),
  }),
})

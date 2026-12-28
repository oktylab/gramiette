import { reminders } from '@/contracts/reminders'
import { ReminderService } from '@/services/days/ReminderService'
import { routes } from './routes'

export default routes(reminders, {
  list: async ({ scope, user }) => ({
    items: await scope.use(ReminderService).plan(user),
  }),
})

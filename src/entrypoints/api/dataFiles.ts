import { APP } from '@/config/app'
import { dataFiles } from '@/contracts/dataFiles'
import { dayOf } from '@/domain/days'
import { CsvService } from '@/services/profile/CsvService'
import { TransferService } from '@/services/profile/TransferService'
import { file } from './http'
import { routes } from './routes'

export default routes(dataFiles, {
  export: async ({ scope, user, query: { format, kind } }) => {
    const day = dayOf(new Date())
    if (format === 'csv')
      return file(await scope.use(CsvService).export(user.id, kind), 'text/csv', `${APP.file}-${kind}-${day}.csv`)
    const everything = await scope.use(TransferService).export(user)
    return file(JSON.stringify(everything, null, 2), 'application/json', `${APP.file}-export-${day}.json`)
  },

  import: ({ scope, user, body }) => scope.use(TransferService).import(user.id, body),
})

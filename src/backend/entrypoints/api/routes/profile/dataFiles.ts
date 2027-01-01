import { dataFiles } from '@/shared/schemas/profile/dataFiles'
import { file } from '@/backend/entrypoints/api/http/responses'
import { routes } from '@/backend/entrypoints/api/http/routeGroup'
import { CsvService } from '@/backend/services/profile/CsvService'
import { DataFileService } from '@/backend/services/profile/DataFileService'
import { TransferService } from '@/backend/services/profile/TransferService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default routes(dataFiles, {
  export: async ({ scope, user, query }) => file(await scope.use(DataFileService).export(user, query)),
  days: async ({ scope, user, query }) => ({ items: await scope.use(CsvService).filledDays(user.id, query.kind) }),
  import: ({ scope, user, body }) => scope.use(TransferService).import(user.id, body),
})

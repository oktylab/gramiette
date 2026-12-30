import { dataFiles } from '@/contracts/dataFiles'
import { file } from '@/entrypoints/api/http'
import { routes } from '@/entrypoints/api/routeGroup'
import { DataFileService } from '@/services/profile/DataFileService'

export default routes(dataFiles, {
  export: async ({ scope, user, query }) => file(await scope.use(DataFileService).export(user, query)),
  import: ({ scope, user, body }) => scope.use(DataFileService).import(user.id, body),
})

import { barcodes } from '@/contracts/barcodes'
import { routes } from '@/entrypoints/api/routeGroup'
import { BarcodeService } from '@/services/foods/BarcodeService'

export default routes(barcodes, {
  get: ({ scope, user, params, query }) => scope.use(BarcodeService).get(user.id, params.code, query.format),
})

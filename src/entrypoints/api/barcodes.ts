import { barcodes } from '@/contracts/barcodes'
import { BarcodeService } from '@/services/foods/BarcodeService'
import { routes } from './routes'

export default routes(barcodes, {
  get: ({ scope, user, params, query }) => scope.use(BarcodeService).get(user.id, params.code, query.format),
})

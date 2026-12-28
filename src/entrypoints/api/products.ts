import { products } from '@/contracts/products'
import { ProductService } from '@/services/foods/ProductService'
import { routes } from './routes'

export default routes(products, {
  list: async ({ scope, user, body }) => ({ items: await scope.use(ProductService).list(user, body) }),
})

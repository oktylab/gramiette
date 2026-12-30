import { products } from '@/contracts/products'
import { routes } from '@/entrypoints/api/routeGroup'
import { ProductService } from '@/services/foods/ProductService'

export default routes(products, {
  list: async ({ scope, user, body }) => ({ items: await scope.use(ProductService).list(user, body) }),
})

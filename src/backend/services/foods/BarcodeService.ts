import type { FoodRow } from '@/backend/database/tables/foods'
import { OpenFoodFactsClient } from '@/backend/clients/openFoodFacts/OpenFoodFactsClient'
import { PROVIDERS } from '@/backend/config/foods/providers'
import type { BarcodeAnswer } from '@/shared/schemas/foods/barcodes'
import { AppError, ProviderError } from '@/shared/core/errors'
import { Service } from '@/backend/core/Service'
import { productCode } from '@/shared/utils/barcode'
import type { BarcodeFormat } from '@/shared/enums/barcode'
import { FoodRepository } from '@/backend/repositories/foods/FoodRepository'
import { FoodService } from './FoodService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class BarcodeService extends Service {
  private readonly foods = this.scope.use(FoodRepository)
  private readonly foodService = this.scope.use(FoodService)
  private readonly openFoodFacts = this.scope.shared.use(OpenFoodFactsClient)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async get(userId: string, raw: string, format?: BarcodeFormat): Promise<BarcodeAnswer> {
    const code = productCode(raw, format)
    if (!code) throw new AppError('invalid_barcode', 'Not a barcode')
    const { main, keys } = code
    const here = await this.foods.byBarcode(userId, keys)
    if (here) return { status: 'found', origin: 'local', provider: null, food: this.foodService.toFood(here) }
    const missing = { status: 'not_found', barcode: main, providerError: null } as const
    try {
      const food = await this.bring(userId, main, keys)
      if (!food) return missing
      const { name: provider } = PROVIDERS.openFoodFacts
      return { status: 'found', origin: 'provider', provider, food: this.foodService.toFood(food) }
    } catch (error) {
      if (!(error instanceof ProviderError)) throw error
      return { ...missing, providerError: error.message }
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async bring(userId: string, code: string, keys: string[]): Promise<FoodRow | null> {
    const found = await this.openFoodFacts.product(code)
    if (!found) return null
    const barcodeAliases = [...new Set([...found.barcodeAliases, ...keys])]
    await this.foodService.save([{ ...found, barcode: found.barcode || code, barcodeAliases }])
    return this.foods.byBarcode(userId, keys)
  }
}

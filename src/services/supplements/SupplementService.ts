import { type Compound as Known, COMPOUNDS } from '@/config/compounds'
import type { Compound, Supplement, SupplementPage, SupplementQuery } from '@/contracts/supplements'
import { AppError } from '@/core/errors'
import { Service } from '@/core/Service'
import { productCode } from '@/domain/barcode'
import { searchKey } from '@/domain/searchKey'
import type { NormalizedSupplement } from '@/domain/supplements'
import { isUuid } from '@/domain/uuid'
import type { Supplement as SupplementRow } from '@/models/supplements'
import { SupplementRepository } from '@/repositories/supplements/SupplementRepository'
import { nutrientShare } from '@/rules/supplements/nutrientShare'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class SupplementService extends Service {
  private readonly rows = this.scope.use(SupplementRepository)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async list(userId: string, { q, category, page, pageSize }: SupplementQuery): Promise<SupplementPage> {
    // one more than is shown says whether there are others
    const found = await this.rows.list(userId, {
      words: searchKey(q),
      category,
      limit: pageSize + 1,
      offset: (page - 1) * pageSize,
    })
    return { items: found.slice(0, pageSize).map((row) => this.toSupplement(row)), hasMore: found.length > pageSize }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async get(userId: string, id: string): Promise<Supplement> {
    const found = isUuid(id) ? await this.rows.get(userId, id) : null
    if (!found) throw new AppError('not_found', 'supplement not found')
    return this.toSupplement(found)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async byBarcode(userId: string, written: string): Promise<Supplement> {
    const code = productCode(written)
    if (!code) throw new AppError('invalid_barcode', 'Not a valid EAN/UPC code')
    const found = await this.rows.byBarcode(userId, code.keys)
    if (!found) throw new AppError('not_found', 'No supplement with this barcode')
    return this.toSupplement(found)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The chemical forms whose nutrient can be worked out exactly.
  compounds(): Compound[] {
    return COMPOUNDS.map((compound: Known) => {
      const { id, name, formula, nutrient } = compound
      return { id, name, formula, nutrient, fraction: nutrientShare(compound) }
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Safe to repeat: by its source and its number there, with the label replaced.
  save(supplement: NormalizedSupplement, ownerId: string | null = null): Promise<string> {
    const searchText = searchKey(supplement.name, supplement.brand)
    return this.rows.put({ ...supplement, ownerId, searchText, updatedAt: new Date() })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Public for the stack, whose repository joins the supplements.
  toSupplement({ searchText: _searchText, createdAt, updatedAt, ...supplement }: SupplementRow): Supplement {
    return { ...supplement, createdAt: createdAt.toISOString(), updatedAt: updatedAt.toISOString() }
  }
}

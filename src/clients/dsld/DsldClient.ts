import { z } from 'zod'
import { ProviderHttp } from '@/clients/ProviderHttp'
import { PROVIDERS } from '@/config/providers'
import type { NormalizedSupplement } from '@/domain/supplements'
import { DsldLabel, supplementOf } from './label'

const Text = z.string().catch('')
const Hits = z.object({
  hits: z.array(
    z.object({
      _id: z.union([z.string(), z.number()]).transform(String),
      _source: z
        .object({ brandName: Text, fullName: Text, offMarket: z.number().catch(0) })
        .catch({ brandName: '', fullName: '', offMarket: 0 }),
    }),
  ),
})

export interface DsldHit {
  id: string
  brand: string
  name: string
  /** no longer sold */
  offMarket: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The label database of the NIH: supplements sold in the US, with the amounts their labels state.
export class DsldClient {
  private readonly http = new ProviderHttp(PROVIDERS.dsld)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async search(words: string, size: number): Promise<DsldHit[]> {
    const query = new URLSearchParams({ q: words, size: String(size) })
    const answer = await this.http.json(`/dsld/v9/search-filter?${query}`, Hits)
    return (answer?.hits ?? []).map(({ _id, _source: { brandName, fullName, offMarket } }) => ({
      id: _id,
      brand: brandName,
      name: fullName,
      offMarket: offMarket === 1,
    }))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async label(id: string): Promise<NormalizedSupplement | null> {
    const label = await this.http.json(`/dsld/v9/label/${id}`, DsldLabel)
    return label && supplementOf(label)
  }
}

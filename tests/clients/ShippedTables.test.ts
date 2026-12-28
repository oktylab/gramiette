import { describe, expect, it } from 'vitest'
import { ShippedTables } from '@/clients/ShippedTables'
import type { NormalizedFood } from '@/domain/food'
import { plain } from '../builders/foods'
import { network } from '../stubs/network'
import { installed } from '../support/shippedTables'

const FOODS = Array.from({ length: 5 }, (_, i) =>
  plain(`${i}`, `Food ${i}`, 100 + i, { sourceUpdatedAt: i ? new Date('2026-01-01') : null }),
)

async function batches(size: number): Promise<NormalizedFood[][]> {
  const all: NormalizedFood[][] = []
  for await (const foods of new ShippedTables().foods('usda', size)) all.push(foods)
  return all
}

describe('ShippedTables', () => {
  it('gives the foods as they were packed, so many at a time', async () => {
    installed({ usda: ['1', FOODS] })
    const read = await batches(2)
    expect(read.map((foods) => foods.length)).toEqual([2, 2, 1])
    expect(read.flat()).toEqual(FOODS)
  })

  it('knows the versions in this app, and none when it was built without them', async () => {
    installed({ usda: ['1', FOODS] })
    expect(await new ShippedTables().versions()).toEqual({ usda: '1' })
    network({ 'catalogue.json': { status: 404 } })
    expect(await new ShippedTables().versions()).toEqual({})
  })

  it('says so when a table is missing', async () => {
    installed({})
    await expect(batches(2)).rejects.toMatchObject({ kind: 'http' })
  })
})

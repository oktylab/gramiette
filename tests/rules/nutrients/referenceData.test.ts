import { expect, it } from 'vitest'
import { DRI_CODES } from '@/domain/nutrients'
import { REFERENCES } from '@/rules/nutrients/referenceData'

it('days needed, and the six that are our assumption', () => {
  expect(DRI_CODES.filter((c) => REFERENCES[c].judge.assumed).sort()).toEqual([
    'copper',
    'iodine',
    'manganese',
    'selenium',
    'vitamin_b5',
    'vitamin_b7',
  ])
  expect(
    (['iron', 'vitamin_c', 'selenium', 'vitamin_d', 'caffeine'] as const).map((c) => REFERENCES[c].judge.minDays),
  ).toEqual([7, 14, 28, 90, 1])
})

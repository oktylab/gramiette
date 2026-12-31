import { describe, expect, it as base } from 'vitest'
import {
  draftAsSold,
  emptyDraft,
  foodDraftOf,
  fromFields,
  missingField,
  toFields,
  toInput,
} from '@/frontend/utils/foods/foodDraft'
import { listedFood } from '../../../plugins/builders/listedFoods'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('grams', { id: 'p1', label: '1 slice', quantity: 30, unit: 'g' as const })
  .extend('cup', { id: 'p2', label: '1 cup', quantity: 240, unit: 'ml' as const })
  .extend(
    'egg',
    listedFood({
      name: 'Egg',
      category: 'eggs',
      nutrients: { energy: 143, protein: 12.6, vitamin_d: 2 },
      nutrientFlags: { vitamin_d: 'estimated' },
      density: 1.03,
      servings: [
        { id: 'p1', label: '1 large', quantity: 50, unit: 'g' },
        { id: 'p2', label: '1 medium', quantity: 44, unit: 'g' },
        { id: 'p3', label: '1 cup', quantity: 240, unit: 'ml' },
      ],
      defaultServingId: 'p2',
      ingredientsText: 'egg',
    }),
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('fromFields and toInput, a food typed from its packet', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stores salt as sodium and kJ as kcal', () => {
    const draft = { ...emptyDraft(), values: { energy: 418.4, salt: 1 } }
    const stored = fromFields(draft, true)
    expect(Object.keys(stored).sort()).toEqual(['energy', 'sodium'])
    expect(stored.energy).toBeCloseTo(100, 6)
    expect(stored.sodium).toBe(400)
    expect(fromFields(draft, false).energy).toBe(418.4)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('turns values per portion into values per 100', () => {
    const draft = {
      ...emptyDraft(),
      name: 'Bar',
      isPerPortion: true,
      portion: { label: '', size: 40 },
      values: { energy: 160, protein: 10 },
    }
    expect(fromFields(draft, false)).toEqual({ energy: 400, protein: 25 })
    expect(toInput(draft, false, 'serving').servings).toEqual([{ label: 'serving', quantity: 40, unit: 'g' }])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps an empty field unknown and a zero a zero', () => {
    expect(fromFields({ ...emptyDraft(), values: { energy: 0, fat: null } }, false)).toEqual({ energy: 0 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('needs a name, the energy, and the weight of a portion when the values are per portion', () => {
    const draft = { ...emptyDraft(), name: 'Bar', values: { energy: 0 } }
    expect(missingField(draft)).toBeNull()
    expect(missingField({ ...draft, name: ' ' })).toBe('name')
    expect(missingField({ ...draft, values: {} })).toBe('energy')
    expect(missingField({ ...draft, isPerPortion: true })).toBe('portion')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows stored values the way a label prints them, and back', () => {
    const values = toFields({ energy: 100, sodium: 400, iron: 1.23 }, true)
    expect(values).toEqual({ energy: 418.4, salt: 1, iron: 1.23 })
    expect(fromFields({ ...emptyDraft(), values }, true).sodium).toBe(400)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.each([
    ['its own photo', 'photo:00000000-0000-4000-8000-000000000001', 'photo:00000000-0000-4000-8000-000000000001'],
    ['not the picture of a product', 'https://images.openfoodfacts.org/images/products/1/front_en.3.400.jpg', null],
  ])('keeps %s', (_, imageUrl, kept) => {
    expect(toInput(foodDraftOf(listedFood({ imageUrl }), false), false, 'portion').imageUrl).toBe(kept)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves out what was not typed', () => {
    expect(toInput({ ...emptyDraft(), name: ' Bar ', brand: ' ', values: { energy: 90 } }, false, 'portion')).toEqual({
      name: 'Bar',
      brand: null,
      barcode: null,
      icon: null,
      imageUrl: null,
      basisUnit: 'g',
      nutrients: { energy: 90 },
      servings: [],
      packageQuantity: null,
    })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('foodDraftOf, from a stored food', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows its usual portion, and never millilitres as grams', ({ grams, cup }) => {
    const thick = { ...grams, id: 'p3', label: '1 thick slice', quantity: 45 }
    expect(foodDraftOf(listedFood({ servings: [grams, thick], defaultServingId: 'p3' }), false).portion).toEqual({
      id: 'p3',
      label: '1 thick slice',
      size: 45,
    })
    const drink = foodDraftOf(listedFood({ servings: [cup] }), false)
    expect(drink.portion.size).toBeNull()
    expect(toInput(drink, false, 'portion').servings).toEqual([cup])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('sends all that it does not show of a food as it was, the usual portion first', ({ egg }) => {
    expect(toInput(foodDraftOf(egg, false), false, 'portion')).toEqual({
      name: 'Egg',
      brand: null,
      barcode: null,
      icon: 'dish',
      imageUrl: null,
      category: 'eggs',
      basisUnit: 'g',
      nutrients: { energy: 143, protein: 12.6, vitamin_d: 2 },
      nutrientFlags: { vitamin_d: 'estimated' },
      density: 1.03,
      servings: [
        { id: 'p2', label: '1 medium', quantity: 44, unit: 'g' },
        { id: 'p1', label: '1 large', quantity: 50, unit: 'g' },
        { id: 'p3', label: '1 cup', quantity: 240, unit: 'ml' },
      ],
      packageQuantity: null,
      ingredientsText: 'egg',
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps the other portions when the one it shows is taken away', ({ grams, cup }) => {
    const draft = foodDraftOf(listedFood({ servings: [grams, cup], defaultServingId: 'p1' }), false)
    const cleared = { ...draft, portion: { label: '', size: null } }
    expect(toInput(cleared, false, 'portion').servings).toEqual([cup])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('starts the powder of a drink without the values and portions of the drink', ({ cup }) => {
    const cocoa = listedFood({
      name: 'Cocoa',
      basisUnit: 'ml',
      servings: [cup],
      nutrientFlags: { energy: 'derived' },
    })
    const draft = draftAsSold(cocoa, false)
    expect(draft).toMatchObject({ name: 'Cocoa', unit: 'g', values: {}, portion: { size: null } })
    const typed = toInput({ ...draft, values: { energy: 380 } }, false, 'portion')
    expect(typed).toMatchObject({ basisUnit: 'g', nutrients: { energy: 380 }, servings: [] })
    expect(typed.nutrientFlags).toBeUndefined()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says "estimated" only about values that were not typed over', () => {
    const flags = { iron: 'estimated', zinc: 'estimated' } as const
    const draft = foodDraftOf(listedFood({ nutrients: { energy: 100, iron: 2, zinc: 3 }, nutrientFlags: flags }), false)
    const typed = { ...draft, values: { ...draft.values, iron: 2.4 } }
    expect(toInput(draft, false, 'portion').nutrientFlags).toEqual(flags)
    expect(toInput(typed, false, 'portion').nutrientFlags).toEqual({ zinc: 'estimated' })
  })
})

import { describe, expect, it as base } from 'vitest'
import { APP_SETTINGS } from '@/shared/config/settings/app'
import { draftOf, withDraft } from '@/frontend/features/you/utils/meals/youMealDraft'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('settings', () => ({
  ...APP_SETTINGS.defaults,
  mealSlots: [
    { id: 'breakfast', name: 'Breakfast' },
    { id: 'lunch', name: 'Lunch', from: '11:30' },
  ],
  mealReminders: { lunch: { enabled: true, time: '13:15' } },
}))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('mealDraft, all there is to say of one meal', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is its name, the hour it begins and its reminder, which has a usual time until it is on', ({ settings }) => {
    expect(draftOf(settings, 'lunch')).toEqual({
      id: 'lunch',
      name: 'Lunch',
      from: '11:30',
      reminder: { enabled: true, time: '13:15' },
    })
    expect(draftOf(settings, 'breakfast')).toMatchObject({ from: '00:00', reminder: { enabled: false, time: '08:00' } })
    expect(draftOf(settings, 'meal_new')).toEqual({
      id: 'meal_new',
      name: '',
      from: '',
      reminder: { enabled: false, time: '12:30' },
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('changes one meal, and keeps neither its usual hour nor an empty name', ({ settings }) => {
    const draft = { ...draftOf(settings, 'breakfast'), name: '  ' }
    expect(withDraft(settings, draft)).toEqual({
      mealSlots: settings.mealSlots,
      mealReminders: settings.mealReminders,
    })
    const later = withDraft(settings, { ...draft, name: ' Brunch ', from: '09:30' })
    expect(later.mealSlots[0]).toEqual({ id: 'breakfast', name: 'Brunch', from: '09:30' })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('puts a new meal at the end, with its reminder', ({ settings }) => {
    const reminder = { enabled: true, time: '17:00' }
    const next = withDraft(settings, { id: 'meal_tea', name: 'Tea', from: '16:30', reminder })
    expect(next.mealSlots.at(-1)).toEqual({ id: 'meal_tea', name: 'Tea', from: '16:30' })
    expect(next.mealReminders).toEqual({ lunch: { enabled: true, time: '13:15' }, meal_tea: reminder })
  })
})

import { type PersonFacts, referencePerson } from '@/backend/utils/nutrients/referencePerson'
import { describe, expect, it } from 'vitest'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('referencePerson, whom the reference values are taken for', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.each<[string, Partial<PersonFacts>, object]>([
    ['somebody who told nothing: a grown-up between the two sets', {}, { sex: 'other', age: 30, lifeStage: 'none' }],
    ['somebody of another sex who chose a set', { sex: 'other', calcAs: 'male' }, { sex: 'male' }],
    ['somebody who chose a set before telling their sex', { calcAs: 'female' }, { sex: 'female' }],
    ['a woman with a choice left over from before', { sex: 'female', calcAs: 'male' }, { sex: 'female' }],
    ['somebody who is 41 this year', { birthYear: 1985 }, { age: 41 }],
    ['a child, for whom the tables begin at 14', { birthYear: 2019 }, { age: 14 }],
    ['a typing error', { birthYear: 1885 }, { age: 100 }],
    ['somebody who is pregnant', { sex: 'female', lifeStage: 'pregnant2' }, { lifeStage: 'pregnant2' }],
  ])('%s', (_who, told, person) => {
    expect(referencePerson({ sex: null, calcAs: null, birthYear: null, ...told }, 2026)).toMatchObject(person)
  })
})

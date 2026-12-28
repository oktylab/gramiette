import classFile from '../../../tooling/eslint/class-file.mjs'
import { ruleTester } from './ruleTester'

const options = [{ suffixes: ['Service', 'Memory'] }]
const filename = 'src/services/WeightService.ts'

ruleTester.run('class-file', classFile, {
  valid: [
    { code: "import { Service } from './Service'\nexport class WeightService extends Service {}", filename, options },
    { code: 'export class FoodMemory {}', filename: 'FoodMemory.ts', options },
    { code: 'export class Clock {}', filename: 'Clock.ts' },
  ],
  invalid: [
    {
      code: 'const cache = new Map()\nexport class WeightService {}',
      filename,
      options,
      errors: [{ messageId: 'beside', data: { what: 'variable' }, line: 1 }],
    },
    {
      code: 'export type Row = { id: string }\nexport class WeightService {}',
      filename,
      options,
      errors: [{ messageId: 'beside', line: 1 }],
    },
    {
      code: 'export class WeightService {}\nexport class OtherService {}',
      filename,
      options,
      errors: [{ messageId: 'two', line: 2 }],
    },
    { code: 'export class WeightService {}', filename: 'weights.ts', options, errors: [{ messageId: 'name' }] },
    { code: 'export class Weights {}', filename: 'Weights.ts', options, errors: [{ messageId: 'suffix' }] },
  ],
})

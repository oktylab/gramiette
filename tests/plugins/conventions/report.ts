import { report } from './run'

const found = report()

console.log(found || 'every convention holds')

process.exitCode = found ? 1 : 0

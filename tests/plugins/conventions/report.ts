import { openCount } from './open'
import { report } from './run'

const found = report()
console.log(found || `every convention holds, but for ${openCount()} places in tests/plugins/conventions/open.json`)
process.exitCode = found ? 1 : 0

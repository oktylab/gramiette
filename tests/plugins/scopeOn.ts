import type { Db } from '@/core/Database'
import { Scope } from '@/core/Scope'
import { Shared } from '@/core/Shared'

export const scopeOn = (db: Db): Scope => new Scope(db, new Shared())

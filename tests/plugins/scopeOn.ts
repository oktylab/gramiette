import type { Db } from '@/core/Database'
import { Scope, Shared } from '@/core/Scope'

export const scopeOn = (db: Db): Scope => new Scope(db, new Shared())

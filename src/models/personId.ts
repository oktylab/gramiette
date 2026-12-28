/* eslint-disable @typescript-eslint/explicit-function-return-type -- the type of a column is longer than the column */
import { uuid } from 'drizzle-orm/pg-core'
import { profiles } from './profiles'

// Whose row it is: it goes when the person does.
export const personId = () =>
  uuid('user_id')
    .references(() => profiles.id, { onDelete: 'cascade' })
    .notNull()

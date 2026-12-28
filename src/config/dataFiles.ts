// Of a file that is read in. Postgres takes 65,535 values in one statement; this many rows of any table stay well below.
export const ROWS_PER_INSERT = 200

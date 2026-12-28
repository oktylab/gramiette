// The same extension as '@electric-sql/pglite/contrib/pg_trgm', under another file name: Android's packaging unpacks
// every *.gz it finds in an app and drops the ending, so a file called pg_trgm.tar.gz is not there any more once the
// APK is built. The same goes for the catalogue.
export const pg_trgm = {
  name: 'pg_trgm',
  setup: () => Promise.resolve({ bundlePath: new URL('./pg_trgm.bundle', import.meta.url) }),
}

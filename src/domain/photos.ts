const SCHEME = 'photo:'

// How a food or an entry names a photo of the person's own, in the field that else holds the address of a picture on
// the internet. It is stored, and in backups.
export const photoAddress = (id: string): string => SCHEME + id

export const photoIdIn = (address: string | null | undefined): string | null =>
  address?.startsWith(SCHEME) ? address.slice(SCHEME.length) : null

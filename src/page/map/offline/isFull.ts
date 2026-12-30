// Whether something failed because the phone has no room left.
export const isFull = (error: unknown): boolean => error instanceof DOMException && error.name === 'QuotaExceededError'

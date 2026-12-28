// A field of a form that nobody wrote in is no text, not an empty one.
export const filled = (typed: string): string | null => typed.trim() || null

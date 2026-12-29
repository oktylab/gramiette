import dynamic from 'next/dynamic'

// A megabyte that only somebody who opens a map needs.
export const LazyMapCanvas = dynamic(async () => (await import('./MapCanvas')).MapCanvas, { ssr: false })

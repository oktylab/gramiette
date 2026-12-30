import dynamic from 'next/dynamic'

export const LazyMapCanvas = dynamic(async () => (await import('./MapCanvas')).MapCanvas, { ssr: false })

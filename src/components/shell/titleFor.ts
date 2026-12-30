import { APP } from '@/config/app'

// "Stats · Gramiette".
export function titleFor(heading: string | null | undefined): string {
  const words = heading?.replace(/\s+/g, ' ').trim()
  return words && words !== APP.name ? `${words} · ${APP.name}` : APP.name
}

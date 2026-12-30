export interface Engine {
  call: (path: string, method?: string, body?: unknown) => Promise<unknown>
}
export function fillMonth(app: Engine, looks: { locale: string; theme?: string }): Promise<{ recipe: string }>

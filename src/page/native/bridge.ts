export interface Bridge {
  isNativePlatform?: () => boolean
  PluginHeaders?: { name: string }[]
  nativeCallback?: (plugin: string, method: string, options: object, answer: (value: unknown) => void) => unknown
  nativePromise?: (plugin: string, method: string, options?: object) => Promise<unknown>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function phone(): Bridge {
  return (typeof window !== 'undefined' && window.Capacitor) || {}
}

export const isNativeApp = (): boolean => !!phone().isNativePlatform?.()

export const hasPlugin = (name: string): boolean => (phone().PluginHeaders ?? []).some((plugin) => plugin.name === name)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function callNative<Answer = unknown>(plugin: string, method: string, options?: object): Promise<Answer> {
  const { nativePromise: ask } = phone()
  if (!ask || !hasPlugin(plugin)) throw new Error(`${plugin} is not available here`)
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- the Java side promises this shape
  return (await ask(plugin, method, options ?? {})) as Answer
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function listenNative<Answer>(plugin: string, method: string, onAnswer: (answer: Answer) => void): void {
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- the Java side promises this shape
  phone().nativeCallback?.(plugin, method, {}, (answer) => answer && onAnswer(answer as Answer))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function codeOf(error: unknown): unknown {
  return error instanceof Error && 'code' in error ? error.code : null
}

import { useSyncExternalStore } from 'react'

// The part of Capacitor's own object the app uses. The app puts it into its web view; a browser has none.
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

// The exported page is drawn without a phone, so the first drawing on the phone says "no plugin" as well.
export const useHasPlugin = (name: string): boolean =>
  useSyncExternalStore(
    pluginsNeverChange,
    () => hasPlugin(name),
    () => false,
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function pluginsNeverChange(): () => void {
  return () => undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What a method of a plugin answers. A plugin's own object is never handed around here: it has a method for every
// name, `then` too, so a promise would wait for it forever.
export async function callNative<Answer = unknown>(plugin: string, method: string, options?: object): Promise<Answer> {
  const { nativePromise: ask } = phone()
  if (!ask || !hasPlugin(plugin)) throw new Error(`${plugin} is not available here`)
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- the Java side promises this shape
  return (await ask(plugin, method, options ?? {})) as Answer
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// For a method that answers again and again, until the plugin is told to stop.
export function listenNative<Answer>(plugin: string, method: string, onAnswer: (answer: Answer) => void): void {
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- the Java side promises this shape
  phone().nativeCallback?.(plugin, method, {}, (answer) => answer && onAnswer(answer as Answer))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What a plugin's refusal is called in Java: "permission", "folder_gone".
export function codeOf(error: unknown): unknown {
  return error instanceof Error && 'code' in error ? error.code : null
}

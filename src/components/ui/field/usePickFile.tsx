import { type ReactNode, useRef } from 'react'

// Opens the phone's file picker from any button: call the first, draw the second.
export function usePickFile(accept: string, onFile: (file: File) => void): [pick: () => void, input: ReactNode] {
  const input = useRef<HTMLInputElement>(null)
  return [
    () => input.current?.click(),
    <input
      key={accept}
      ref={input}
      type="file"
      accept={accept}
      tabIndex={-1}
      hidden
      onChange={({ target }) => {
        const file = target.files?.[0]
        // the same file can be chosen again
        target.value = ''
        if (file) onFile(file)
      }}
    />,
  ]
}

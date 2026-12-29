import { copyText } from './clipboard'
import { callNative, hasPlugin } from '@/page/native/native'

// Without a share sheet, as in a browser on a computer, the text is copied.
export async function shareText(title: string, text: string): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (hasPlugin('Files')) await callNative('Files', 'text', { title, text })
    else await navigator.share({ title, text })
    return 'shared'
  } catch (error) {
    // closed without sending: that was the answer
    if (error instanceof Error && error.name === 'AbortError') return 'shared'
  }
  return (await copyText(text)) ? 'copied' : 'failed'
}

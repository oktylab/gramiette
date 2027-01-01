import { useContext, useEffect } from 'react'
import { AppAddressContext } from '@/frontend/hooks/app/useAppPath'
import { uiEmojiMoves } from '@/frontend/services/ui/UiEmojiMoves'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useUiEmojiLeft(owner: string): void {
  const { path, query } = useContext(AppAddressContext)
  useEffect(() => () => uiEmojiMoves.leave(owner), [owner, path, query])
}

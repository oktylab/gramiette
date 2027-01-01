import { type ReactElement, useSyncExternalStore } from 'react'
import { UI_EMOJI_LOOKS } from '@/frontend/config/ui/ui'
import { UI_EMOJI_MOVING_LOOKS, type UiEmoji } from '@/frontend/config/ui/uiEmojis'
import { uiEmojiMoves } from '@/frontend/services/ui/UiEmojiMoves'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiEmojiMovingProps {
  name: UiEmoji
  look: keyof typeof UI_EMOJI_LOOKS
  place: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiEmojiMoving({ name, look, place }: UiEmojiMovingProps): ReactElement {
  const now = useSyncExternalStore(uiEmojiMoves.subscribe, uiEmojiMoves.now, uiEmojiMoves.now)
  const move = now?.place === place ? now : null
  return (
    <span
      className={uiLooks(UI_EMOJI_MOVING_LOOKS.box, UI_EMOJI_LOOKS[look])}
      data-moves={move?.isReady ? '' : undefined}
    >
      <img className={UI_EMOJI_MOVING_LOOKS.still} src={`/emoji/${name}.svg`} alt="" draggable={false} />
      {move && (
        <img
          key={move.run}
          className={UI_EMOJI_MOVING_LOOKS.film}
          src={`/emoji/${name}.film.svg?run=${move.run}`}
          alt=""
          draggable={false}
          onLoad={({ currentTarget }) =>
            void currentTarget.decode().then(
              () => uiEmojiMoves.ready(move.run),
              () => uiEmojiMoves.fail(move.run),
            )
          }
          onError={() => uiEmojiMoves.fail(move.run)}
        />
      )}
    </span>
  )
}

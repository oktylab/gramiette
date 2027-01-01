import { LOG_FILE, LOG_PIECE_MS } from '@/frontend/config/log'
import { callUnseen, listenUnseen } from '@/frontend/services/phone/phoneBridge'
import type { UiSpan } from '@/frontend/schemas/uiShapes'
import type { PhoneFile } from '@/frontend/services/phone/phoneShare'
import type { LogPart, LogPiece, LogPlaces } from './logPlaces'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class LogPhonePlaces implements LogPlaces {
  readonly add = (lines: string): Promise<void> => callUnseen('Log', 'add', { lines })

  readonly follow = (hear: (lines: string) => void): (() => void) => {
    listenUnseen<{ lines: string }>('Log', 'follow', ({ lines }) => hear(lines))
    return () => void callUnseen('Log', 'followNoMore').catch(() => null)
  }

  readonly pieces = async (): Promise<LogPiece[]> => {
    const { pieces } = await callUnseen<{ pieces: LogPiece[] }>('Log', 'pieces', { every: LOG_PIECE_MS })
    return pieces
  }

  readonly make = async (part: LogPart): Promise<PhoneFile> => {
    const { bytes } = await callUnseen<{ bytes: number }>('Log', 'make', part)
    return { name: part.name, mime: LOG_FILE.mime, bytes, content: null }
  }

  readonly remove = ({ from, to }: UiSpan): Promise<void> => callUnseen('Log', 'remove', { from, to })

  readonly forget = (): Promise<void> => callUnseen('Log', 'forget')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const logPhonePlaces = new LogPhonePlaces()

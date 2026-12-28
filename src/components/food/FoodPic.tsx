import Image from 'next/image'
import { type ReactNode, useEffect, useState } from 'react'
import type { FoodIcon } from '@/domain/foodIcons'
import { FOOD_SHAPES } from './foodIcons.gen'
import { usePicture } from './usePicture'

const AGAIN_MS = 1500

// Open Food Facts keeps each picture in three sizes: the one of 200 px is sharp here and a third of the weight.
const small = (url: string): string =>
  url.startsWith('https://images.openfoodfacts.org/') ? url.replace(/\.(400|full)\.jpg$/, '.200.jpg') : url

interface Props {
  src: string | null
  icon: FoodIcon
  /** at the top of the sheet */
  big?: boolean
}

// The picture of a food, or the drawing of its kind where there is none, or none yet.
export function FoodPic({ src, icon, big }: Props): ReactNode {
  const { source, isOwn } = usePicture(src)
  const [state, setState] = useState<'loading' | 'shown' | 'failed'>('loading')
  const [attempt, setAttempt] = useState(1)
  useEffect(() => {
    // Once more, so that a connection that drops for a moment does not cost the picture.
    if (state !== 'failed' || attempt > 1) return
    const timer = window.setTimeout(() => {
      setAttempt(2)
      setState('loading')
    }, AGAIN_MS)
    return () => window.clearTimeout(timer)
  }, [state, attempt])
  const look = ['fpic', big && 'big', isOwn && 'own', state === 'shown' && 'there'].filter(Boolean).join(' ')
  return (
    <span className={look} aria-hidden="true">
      <svg className="icn" viewBox="0 0 24 24" focusable="false">
        <path d={FOOD_SHAPES[icon]} />
      </svg>
      {source && state !== 'failed' && (
        <Image
          key={attempt}
          unoptimized
          src={small(source)}
          alt=""
          width={56}
          height={56}
          referrerPolicy="no-referrer"
          loading={big ? 'eager' : 'lazy'}
          onLoad={() => setState('shown')}
          onError={() => setState('failed')}
        />
      )}
    </span>
  )
}

import Image from 'next/image'
import { type ReactElement, useEffect, useState } from 'react'
import type { FoodIcon } from '@/domain/foodIcons'
import { usePicture } from './usePicture'
import { AGAIN_MS } from './FoodPic.const'
import type { EdgeFill } from './edgeFill'
import { pictureEdges } from './PictureEdges'
import { isProductPicture, smallPicture } from './smallPicture'

interface FoodPicProps {
  src: string | null
  icon: FoodIcon
  /** at the top of the sheet */
  big?: boolean
}

// The picture of a food, whole, with its own colours around it; or the drawing of its kind where there is none, or none yet.
export function FoodPic({ src, icon, big }: FoodPicProps): ReactElement {
  const { source } = usePicture(src)
  const [state, setState] = useState<'loading' | 'shown' | 'failed'>('loading')
  const [attempt, setAttempt] = useState(1)
  const [fill, setFill] = useState<EdgeFill | null>(null)
  useEffect(() => {
    // Once more, so that a connection that drops for a moment does not cost the picture.
    if (state !== 'failed' || attempt > 1) return
    const timer = window.setTimeout(() => {
      setAttempt(2)
      setState('loading')
    }, AGAIN_MS)
    return () => window.clearTimeout(timer)
  }, [state, attempt])
  const look = ['fpic', big && 'big', state === 'shown' && 'there'].filter(Boolean).join(' ')
  return (
    <span className={look} style={{ background: fill?.background }} aria-hidden="true">
      <img className="icn" src={`/foods/${icon}.svg`} alt="" />
      {source && state !== 'failed' && (
        <Image
          key={attempt}
          unoptimized
          src={smallPicture(source)}
          alt=""
          width={56}
          height={56}
          style={{ maskImage: fill?.maskImage }}
          crossOrigin={isProductPicture(source) ? 'anonymous' : undefined}
          referrerPolicy="no-referrer"
          loading={big ? 'eager' : 'lazy'}
          onLoad={(event) => {
            if (src) setFill(pictureEdges.of(event.currentTarget, src))
            setState('shown')
          }}
          onError={() => setState('failed')}
        />
      )}
    </span>
  )
}

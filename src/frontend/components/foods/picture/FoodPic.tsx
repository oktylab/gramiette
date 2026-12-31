import Image from 'next/image'
import { type ReactElement, useEffect, useState } from 'react'
import type { UiEmoji } from '@/frontend/config/ui/uiEmojis'
import { UiIcon } from '@/frontend/components/ui'
import { FOOD_PIC_LOOK, FOOD_PIC_LOOKS } from '@/frontend/config/foods/foodLooks'
import { useFoodPicture } from '@/frontend/hooks/foods/picture/useFoodPicture'
import { pictureEdges } from '@/frontend/services/pictures/PictureEdges'
import type { FoodEdgeFill } from '@/frontend/utils/foods/foodEdgeFill'
import { uiEmoji } from '@/frontend/utils/ui/uiEmoji'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodPicProps {
  src: string | null
  icon: UiEmoji
  look?: Exclude<keyof typeof FOOD_PIC_LOOKS, 'sign'>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodPic({ src, icon, look = 'row' }: FoodPicProps): ReactElement {
  const source = useFoodPicture(src)
  const isProduct = !!source?.startsWith('https://images.openfoodfacts.org/')
  const [state, setState] = useState<'loading' | 'shown' | 'failed'>('loading')
  const [attempt, setAttempt] = useState(1)
  const [fill, setFill] = useState<FoodEdgeFill | null>(null)
  useEffect(() => {
    if (state !== 'failed' || attempt > 1) return
    const timer = window.setTimeout(() => {
      setAttempt(2)
      setState('loading')
    }, 1500)
    return () => window.clearTimeout(timer)
  }, [state, attempt])
  const isShown = state === 'shown'
  return (
    <span
      className={uiLooks(
        FOOD_PIC_LOOK,
        FOOD_PIC_LOOKS[look],
        isShown && 'after:absolute after:inset-0 after:rounded-[inherit] after:inset-ring after:inset-ring-hairline',
      )}
      style={{ background: fill?.background }}
      aria-hidden="true"
    >
      {!isShown && <UiIcon name={uiEmoji(icon)} />}
      {source && state !== 'failed' && (
        <Image
          key={attempt}
          unoptimized
          src={isProduct ? source.replace(/\.(400|full)\.jpg$/, '.200.jpg') : source}
          alt=""
          width={56}
          height={56}
          className={uiLooks(
            'absolute inset-0 size-full object-contain transition-opacity duration-fast ease-soft',
            isShown ? 'opacity-100' : 'opacity-0',
          )}
          style={{ maskImage: fill?.maskImage }}
          crossOrigin={isProduct ? 'anonymous' : undefined}
          referrerPolicy="no-referrer"
          loading={look === 'row' ? 'lazy' : 'eager'}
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

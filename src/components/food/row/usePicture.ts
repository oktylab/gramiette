import { photos } from '@/contracts/photos'
import { photoIdIn } from '@/domain/photos'
import { useAnswer } from '@/page/api/useAnswer'
import { jpegSource } from '@/page/photo/shrink'

interface Picture {
  /** what an image shows; null: none, or not here yet */
  source: string | null
  /** a photo of the person's own, and not the picture of a product */
  isOwn: boolean
}

// A photo lies in the database and is asked for; the picture of a product has an address on the internet.
export function usePicture(address: string | null): Picture {
  const id = photoIdIn(address)
  const { data } = useAnswer(photos.get, id === null ? null : { params: { id } })
  if (id === null) return { source: address, isOwn: false }
  return { source: data ? jpegSource(data.data) : null, isOwn: true }
}

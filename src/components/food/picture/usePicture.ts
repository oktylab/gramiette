import { photos } from '@/contracts/photos'
import { photoIdIn } from '@/domain/photos'
import { useLater } from '@/page/api/useLater'
import { jpegSource } from '@/page/files/shrink'

interface Picture {
  source: string | null
}

export function usePicture(address: string | null): Picture {
  const id = photoIdIn(address)
  const data = useLater(photos.get, id === null ? null : { params: { id } })
  if (id === null) return { source: address }
  return { source: data ? jpegSource(data.data) : null }
}

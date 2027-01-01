import { useQuery } from '@tanstack/react-query'
import { photoIdIn } from '@/shared/utils/photoAddress'
import { jpegSource } from '@/frontend/services/pictures/pictureShrink'
import { foodQueries } from '@/frontend/queries/foodQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodPicture(address: string | null): string | null {
  const id = photoIdIn(address)
  const { data } = useQuery({ ...foodQueries.photo(id ?? ''), enabled: id !== null })
  if (id === null) return address
  return data ? jpegSource(data.item) : null
}

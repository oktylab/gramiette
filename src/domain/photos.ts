import { z } from 'zod'

const SCHEME = 'photo:'

export const photoAddress = (id: string): string => SCHEME + id

export const photoIdIn = (address: string | null | undefined): string | null =>
  address?.startsWith(SCHEME) ? address.slice(SCHEME.length) : null

export const PhotoAddress = z.string().refine((address) => z.guid().safeParse(photoIdIn(address)).success)

const PRODUCTS = 'https://images.openfoodfacts.org/'

// It lets its pictures be read, when they are asked for in that way.
export const isProductPicture = (url: string): boolean => url.startsWith(PRODUCTS)

// Open Food Facts keeps each picture in three sizes: the one of 200 px is sharp here and a third of the weight.
export const smallPicture = (url: string): string =>
  isProductPicture(url) ? url.replace(/\.(400|full)\.jpg$/, '.200.jpg') : url

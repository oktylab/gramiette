// Open Food Facts keeps each picture in three sizes: the one of 200 px is sharp here and a third of the weight.
export const smallPicture = (url: string): string =>
  url.startsWith('https://images.openfoodfacts.org/') ? url.replace(/\.(400|full)\.jpg$/, '.200.jpg') : url

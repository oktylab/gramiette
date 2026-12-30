import image from 'next/dist/shared/lib/image-external.js'

// Node gives the whole module where Next gives its default, and an image is no component then.
export default image.default

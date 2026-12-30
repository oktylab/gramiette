// One element of a place, waiting: the real one with a bar for each line of text and a block for each picture.
export interface Part {
  tag: string
  className: string
  /** as it is written in the page */
  style: string
  html: string
  /** as high as it was. Only on this phone, and only while nothing changes the size of its text */
  height?: number | undefined
}

export interface Look {
  version: string
  /** what makes the same thing another size */
  on: string
  parts: Part[]
}

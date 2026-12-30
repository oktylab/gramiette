// The needle of a scale and the marks beside it, which fade to the sides: from the outermost to the needle. The launcher
// icon, the first screen and the notice draw the same shapes. `strength` is for one colour, `tone` for the yellow ground,
// and `smallTone` for a picture so small that the outermost would be lost.
export const MARK = [
  {
    path: 'M18.50 85.66A9.50 9.50 0 0 1 35.75 77.69L48.75 105.84A9.50 9.50 0 0 1 31.50 113.81ZM220.25 77.69A9.50 9.50 0 0 1 237.50 85.66L224.50 113.81A9.50 9.50 0 0 1 207.25 105.84Z',
    strength: 0.52,
    tone: '#F7C000',
    smallTone: '#EFB000',
  },
  {
    path: 'M47.73 73.09A9.50 9.50 0 0 1 65.88 67.47L75.05 97.08A9.50 9.50 0 0 1 56.91 102.70ZM190.12 67.47A9.50 9.50 0 0 1 208.27 73.09L199.09 102.70A9.50 9.50 0 0 1 180.95 97.08Z',
    strength: 0.68,
    tone: '#EFAE00',
    smallTone: '#E7A200',
  },
  {
    path: 'M78.40 64.48A9.50 9.50 0 0 1 97.13 61.30L102.32 91.86A9.50 9.50 0 0 1 83.59 95.04ZM158.87 61.30A9.50 9.50 0 0 1 177.60 64.48L172.41 95.04A9.50 9.50 0 0 1 153.68 91.86Z',
    strength: 0.85,
    tone: '#E39A00',
    smallTone: '#DD9200',
  },
  {
    path: 'M110.05 69.32A18.00 18.00 0 1 1 145.95 69.32L136.98 191.66A9.00 9.00 0 0 1 119.02 191.66Z',
    strength: 1,
    tone: '#17130A',
    smallTone: '#17130A',
  },
] as const
export const GROUND = '#FFD21F'

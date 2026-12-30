import { nameOfArea } from './nameOfArea'
import { Remembered } from './Remembered'

// What places are called.
export const areaNames = new Remembered(nameOfArea, ({ lat, lon }) => `${lat},${lon}`)

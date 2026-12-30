import { setWorkerUrl } from 'maplibre-gl'
import { addKeptTiles } from './style/keptProtocol'

// What the library has to know once, before the first map.
setWorkerUrl('/map/worker.mjs')
addKeptTiles()

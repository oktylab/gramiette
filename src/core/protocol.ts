export interface EngineRequest {
  id: number
  method: string
  /** path and query, /api/v1/me?x=1 */
  url: string
  headers: [string, string][]
  body: ArrayBuffer | null
}

export interface EngineResponse {
  id: number
  status: number
  headers: [string, string][]
  body: ArrayBuffer | null
}

export type BootStep = 'opening' | 'catalogue' | 'migrating' | 'ready'

// Damaged offers a backup, busy asks to close the other window of the app.
export type BootFailure = 'damaged' | 'busy' | 'other'

export type FromWorker =
  | { type: 'response'; res: EngineResponse }
  // done is the share of the whole start, 0 to 1
  | { type: 'boot'; step: BootStep; done: number }
  | { type: 'boot-error'; code: BootFailure; message: string }
  // how much of a backup is packed, or of one that is taken back in, 0 to 1
  | { type: 'packing'; done: number }

export type ToWorker = { type: 'request'; req: EngineRequest } | { type: 'abort'; id: number }

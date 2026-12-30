export interface EngineRequest {
  id: number
  method: string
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

export type BootFailure = 'damaged' | 'busy' | 'other'

export type FromWorker =
  | { type: 'response'; res: EngineResponse }
  | { type: 'boot'; step: BootStep; done: number }
  | { type: 'boot-error'; code: BootFailure; message: string }
  | { type: 'packing'; done: number }

export type ToWorker = { type: 'request'; req: EngineRequest } | { type: 'abort'; id: number }

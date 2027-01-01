import { registerHooks } from 'node:module'
import type { DrawnApp } from './drawAll'
import { HeldWorld } from './HeldWorld'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function drawPages(): Promise<DrawnApp> {
  const image = new URL('../config/image.ts', import.meta.url).href
  const hook = registerHooks({ resolve: (name, from, next) => next(name === 'next/image' ? image : name, from) })
  const world = new HeldWorld()
  world.hold()
  try {
    return await drawIn(world)
  } finally {
    world.release()
    hook.deregister()
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function drawIn(world: HeldWorld): Promise<DrawnApp> {
  const { openNodeDb } = await import('@/backend/database/postgres/nodeDb')
  const { openDatabase } = await import('@/backend/entrypoints/api/http/OpenDatabase')
  const { router } = await import('@/backend/entrypoints/api/http/Router')
  const { drawAll } = await import('./drawAll')
  const database = await openNodeDb()
  openDatabase.set(database)
  try {
    return await drawAll((request) => {
      if (request.method !== 'GET') world.pass()
      return router.answer(request)
    })
  } finally {
    openDatabase.set(null)
    await database.close()
  }
}

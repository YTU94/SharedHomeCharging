import { selectFrom, insertInto, updateWhere } from './supabase'
import type { Charger } from '../types/index'

/** 列出某用户发布的所有家充（含未共享） */
export async function listMyChargers(ownerId: string) {
  return selectFrom<Charger[]>('chargers', {
    select: '*',
    filter: { owner_id: `eq.${ownerId}` },
    order: 'created_at.desc',
  })
}

/** 查询所有共享中的家充（带 owner profile） */
export async function listSharedChargers(filter?: { brand?: string }) {
  const f: Record<string, string> = { is_shared: 'eq.true' }
  if (filter?.brand) f.brand = `eq.${filter.brand}`
  return selectFrom<Charger[]>('chargers', {
    select: '*,owner:profiles(id,name,phone)',
    filter: f,
    order: 'created_at.desc',
  })
}

/** 共享中的家充总数 */
export async function countSharedChargers() {
  const r = await selectFrom<Charger[]>('chargers', {
    select: 'id',
    filter: { is_shared: 'eq.true' },
    prefer: 'count=exact',
    limit: 1,
  })
  return r.count ?? r.data?.length ?? 0
}

/** 充电桩详情 */
export async function getCharger(id: string) {
  return selectFrom<Charger>('chargers', {
    select: '*,owner:profiles(id,name,phone)',
    filter: { id: `eq.${id}`, is_shared: 'eq.true' },
    single: true,
  })
}

export async function getMyCharger(id: string, ownerId: string) {
  return selectFrom<Charger>('chargers', {
    select: '*',
    filter: { id: `eq.${id}`, owner_id: `eq.${ownerId}` },
    single: true,
  })
}

export async function createCharger(payload: Partial<Charger>) {
  return insertInto<Charger[]>('chargers', payload)
}

export async function updateCharger(id: string, payload: Partial<Charger>) {
  return updateWhere<Charger[]>('chargers', { id: `eq.${id}` }, payload)
}

export async function toggleSharing(id: string, is_shared: boolean) {
  return updateWhere<Charger[]>('chargers', { id: `eq.${id}` }, { is_shared })
}

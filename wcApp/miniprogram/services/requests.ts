import { selectFrom, insertInto, updateWhere } from './supabase'
import type { RentalRequest, RequestStatus } from '../types/index'
import { createNotification } from './notifications'

/** 我发出的申请（renter） */
export async function listSentRequests(userId: string) {
  return selectFrom<RentalRequest[]>('rental_requests', {
    select: '*,charger:chargers(*),owner:profiles!owner_id(id,name,phone)',
    filter: { renter_id: `eq.${userId}` },
    order: 'created_at.desc',
  })
}

/** 我收到的申请（owner） */
export async function listReceivedRequests(
  userId: string,
  filter?: { chargerId?: string }
) {
  const f: Record<string, string> = { owner_id: `eq.${userId}` }
  if (filter?.chargerId) f.charger_id = `eq.${filter.chargerId}`
  return selectFrom<RentalRequest[]>('rental_requests', {
    select: '*,charger:chargers(*),renter:profiles!renter_id(id,name,phone)',
    filter: f,
    order: 'created_at.desc',
  })
}

export async function createRentalRequest(input: {
  charger_id: string
  renter_id: string
  owner_id: string
  start_time: string
  end_time: string
  estimated_kwh: number
  estimated_cost: number
  message: string
  /** 用于通知文案 */
  brand?: string
}) {
  const { data, error } = await insertInto<RentalRequest[]>('rental_requests', {
    charger_id: input.charger_id,
    renter_id: input.renter_id,
    owner_id: input.owner_id,
    start_time: input.start_time,
    end_time: input.end_time,
    estimated_kwh: input.estimated_kwh,
    estimated_cost: input.estimated_cost,
    message: input.message,
    status: 'pending',
  })
  if (error || !data || data.length === 0) return { request: null, error }
  const request = data[0]

  // 通知车主
  await createNotification({
    user_id: input.owner_id,
    request_id: request.id,
    type: 'new_request',
    title: '收到新的租用申请',
    body: `有用户申请使用您的 ${input.brand || ''} 充电桩`,
  })

  return { request, error: null }
}

export async function cancelRequest(id: string) {
  return updateWhere<RentalRequest[]>(
    'rental_requests',
    { id: `eq.${id}` },
    { status: 'cancelled' }
  )
}

export async function actOnRequest(input: {
  id: string
  status: 'accepted' | 'rejected'
  reply: string
  renter_id: string
  brand: string
}) {
  const upd = await updateWhere<RentalRequest[]>(
    'rental_requests',
    { id: `eq.${input.id}` },
    { status: input.status, reply: input.reply }
  )
  if (upd.error) return upd

  await createNotification({
    user_id: input.renter_id,
    request_id: input.id,
    type:
      input.status === 'accepted' ? 'request_accepted' : 'request_rejected',
    title:
      input.status === 'accepted' ? '租用申请已通过' : '租用申请被拒绝',
    body:
      input.status === 'accepted'
        ? `您对 ${input.brand} 充电桩的申请已通过，请联系车主。`
        : `您的申请未被接受${input.reply ? '：' + input.reply : ''}`,
  })

  return upd
}

export type { RequestStatus }

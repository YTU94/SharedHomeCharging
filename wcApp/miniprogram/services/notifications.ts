import { selectFrom, insertInto, updateWhere } from './supabase'
import type { Notification } from '../types/index'

export async function listMyNotifications(userId: string) {
  return selectFrom<Notification[]>('notifications', {
    select: '*',
    filter: { user_id: `eq.${userId}` },
    order: 'created_at.desc',
    limit: 50,
  })
}

export async function countUnread(userId: string) {
  const r = await selectFrom<Notification[]>('notifications', {
    select: 'id',
    filter: { user_id: `eq.${userId}`, is_read: 'eq.false' },
    prefer: 'count=exact',
    limit: 1,
  })
  return r.count ?? r.data?.length ?? 0
}

export async function markAsRead(id: string) {
  return updateWhere<Notification[]>(
    'notifications',
    { id: `eq.${id}` },
    { is_read: true }
  )
}

export async function markAllRead(userId: string) {
  return updateWhere<Notification[]>(
    'notifications',
    { user_id: `eq.${userId}`, is_read: 'eq.false' },
    { is_read: true }
  )
}

export async function createNotification(input: {
  user_id: string
  request_id: string
  type: string
  title: string
  body: string
}) {
  return insertInto<Notification[]>('notifications', {
    ...input,
    is_read: false,
  })
}

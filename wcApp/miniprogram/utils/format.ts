import { RequestStatus } from '../types/index'

export const STATUS_LABEL: Record<RequestStatus, string> = {
  pending: '待审核',
  accepted: '已接受',
  rejected: '已拒绝',
  cancelled: '已取消',
  completed: '已完成',
}

export const STATUS_TAG_CLASS: Record<RequestStatus, string> = {
  pending: 'tag-warn',
  accepted: 'tag-success',
  rejected: 'tag-danger',
  cancelled: 'tag-muted',
  completed: 'tag-primary',
}

export function pad2(n: number) {
  return n < 10 ? `0${n}` : `${n}`
}

export function formatDateTime(iso?: string) {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const m = pad2(d.getMonth() + 1)
  const day = pad2(d.getDate())
  const h = pad2(d.getHours())
  const mm = pad2(d.getMinutes())
  return `${m}-${day} ${h}:${mm}`
}

export function formatTime(iso?: string) {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

export function totalRate(electricity: number, service: number) {
  return Number((electricity + service).toFixed(3))
}

export function estCost(kwh: number, electricity: number, service: number) {
  return Number((kwh * (electricity + service)).toFixed(2))
}

/** 把本地 datetime-local 字符串（YYYY-MM-DDTHH:mm）转 ISO */
export function localToISO(local: string) {
  if (!local) return ''
  const d = new Date(local)
  return isNaN(d.getTime()) ? '' : d.toISOString()
}

export function nowIsoOffsetDays(days: number) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString()
}

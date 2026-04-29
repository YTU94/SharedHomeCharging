import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../env'
import { getSession } from '../utils/storage'

export interface RestQuery {
  /** ?select= */
  select?: string
  /** key=value 形式的过滤，例如 { id: 'eq.xxx', is_shared: 'eq.true' } */
  filter?: Record<string, string>
  /** 排序，例如 'created_at.desc' */
  order?: string
  limit?: number
  /** Prefer 头，例如 'return=representation,count=exact' */
  prefer?: string
  /** 仅取首条 */
  single?: boolean
}

function buildUrl(table: string, q: RestQuery = {}) {
  const params: string[] = []
  if (q.select) params.push(`select=${encodeURIComponent(q.select)}`)
  if (q.filter) {
    for (const k of Object.keys(q.filter)) {
      params.push(`${encodeURIComponent(k)}=${encodeURIComponent(q.filter[k])}`)
    }
  }
  if (q.order) params.push(`order=${encodeURIComponent(q.order)}`)
  if (q.limit) params.push(`limit=${q.limit}`)
  const qs = params.length ? `?${params.join('&')}` : ''
  return `${SUPABASE_URL}/rest/v1/${table}${qs}`
}

function authHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: SUPABASE_ANON_KEY,
    'Content-Type': 'application/json',
  }
  const s = getSession()
  if (s?.access_token) {
    headers.Authorization = `Bearer ${s.access_token}`
  } else {
    headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`
  }
  return headers
}

function request<T = any>(opt: {
  url: string
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE' | 'PUT'
  data?: any
  extraHeaders?: Record<string, string>
}): Promise<{ data: T | null; error: Error | null; count?: number | null }> {
  return new Promise((resolve) => {
    wx.request({
      url: opt.url,
      method: opt.method,
      data: opt.data,
      header: { ...authHeaders(), ...(opt.extraHeaders || {}) },
      success: (res) => {
        const status = res.statusCode
        if (status >= 200 && status < 300) {
          const countHeader =
            (res.header as any)?.['content-range'] ||
            (res.header as any)?.['Content-Range']
          let count: number | null = null
          if (typeof countHeader === 'string' && countHeader.includes('/')) {
            const c = countHeader.split('/')[1]
            count = c === '*' ? null : Number(c)
          }
          resolve({ data: res.data as T, error: null, count })
        } else {
          const body: any = res.data
          const message =
            body?.message || body?.error_description || body?.error || `HTTP ${status}`
          resolve({ data: null, error: new Error(message) })
        }
      },
      fail: (e) => {
        resolve({ data: null, error: new Error(e.errMsg || '网络请求失败') })
      },
    })
  })
}

/* -------------- 通用 PostgREST 操作 -------------- */

export async function selectFrom<T = any>(table: string, q: RestQuery = {}) {
  const url = buildUrl(table, q)
  const extraHeaders: Record<string, string> = {}
  if (q.single) extraHeaders.Accept = 'application/vnd.pgrst.object+json'
  if (q.prefer) extraHeaders.Prefer = q.prefer
  return request<T>({ url, method: 'GET', extraHeaders })
}

export async function insertInto<T = any>(
  table: string,
  data: any,
  options?: { returning?: boolean }
) {
  const url = `${SUPABASE_URL}/rest/v1/${table}`
  const extraHeaders: Record<string, string> = {
    Prefer: options?.returning === false ? 'return=minimal' : 'return=representation',
  }
  return request<T>({ url, method: 'POST', data, extraHeaders })
}

export async function updateWhere<T = any>(
  table: string,
  filter: Record<string, string>,
  data: any
) {
  const url = buildUrl(table, { filter })
  const extraHeaders: Record<string, string> = {
    Prefer: 'return=representation',
  }
  return request<T>({ url, method: 'PATCH', data, extraHeaders })
}

export async function deleteWhere<T = any>(
  table: string,
  filter: Record<string, string>
) {
  const url = buildUrl(table, { filter })
  return request<T>({ url, method: 'DELETE' })
}

/* -------------- 给 auth.ts 用的底层调用 -------------- */

export function authRequest<T = any>(opt: {
  path: string // e.g. '/auth/v1/token?grant_type=password'
  method: 'POST' | 'GET'
  data?: any
  withAuth?: boolean
}) {
  const headers: Record<string, string> = {
    apikey: SUPABASE_ANON_KEY,
    'Content-Type': 'application/json',
  }
  if (opt.withAuth) {
    const s = getSession()
    if (s?.access_token) headers.Authorization = `Bearer ${s.access_token}`
  }
  return request<T>({
    url: `${SUPABASE_URL}${opt.path}`,
    method: opt.method,
    data: opt.data,
    extraHeaders: headers,
  })
}

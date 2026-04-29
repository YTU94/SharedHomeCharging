import { authRequest } from './supabase'
import { setSession, clearSession, getSession } from '../utils/storage'
import type { AuthSession } from '../types/index'

interface SupabaseAuthSuccess {
  access_token: string
  refresh_token: string
  expires_in: number
  expires_at?: number
  token_type: string
  user: {
    id: string
    email: string
    user_metadata?: { name?: string; phone?: string }
  }
}

function persist(res: SupabaseAuthSuccess | null) {
  if (!res || !res.access_token) return null
  const expires_at =
    res.expires_at ?? Math.floor(Date.now() / 1000) + (res.expires_in || 3600)
  const session: AuthSession = {
    access_token: res.access_token,
    refresh_token: res.refresh_token,
    expires_at,
    user: {
      id: res.user.id,
      email: res.user.email,
      user_metadata: res.user.user_metadata,
    },
  }
  setSession(session)
  return session
}

export async function signIn(email: string, password: string) {
  const { data, error } = await authRequest<SupabaseAuthSuccess>({
    path: '/auth/v1/token?grant_type=password',
    method: 'POST',
    data: { email, password },
  })
  if (error) return { session: null, error }
  return { session: persist(data), error: null }
}

export async function signUp(input: {
  email: string
  password: string
  name: string
  phone: string
}) {
  const { data, error } = await authRequest<SupabaseAuthSuccess>({
    path: '/auth/v1/signup',
    method: 'POST',
    data: {
      email: input.email,
      password: input.password,
      data: { name: input.name, phone: input.phone },
    },
  })
  if (error) return { session: null, error }
  // 若 Supabase 启用了邮箱确认，access_token 可能为空，此时只算注册成功
  return { session: persist(data), error: null }
}

export async function signOut() {
  const s = getSession()
  if (s?.access_token) {
    await authRequest({
      path: '/auth/v1/logout',
      method: 'POST',
      withAuth: true,
    })
  }
  clearSession()
}

/** 主动刷新 token（在 401 时由调用方触发） */
export async function refreshSession() {
  const s = getSession()
  if (!s?.refresh_token) return null
  const { data } = await authRequest<SupabaseAuthSuccess>({
    path: '/auth/v1/token?grant_type=refresh_token',
    method: 'POST',
    data: { refresh_token: s.refresh_token },
  })
  return persist(data)
}

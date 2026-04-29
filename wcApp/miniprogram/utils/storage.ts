import { AuthSession } from '../types/index'

const SESSION_KEY = 'auth_session'

export function getSession(): AuthSession | null {
  try {
    const v = wx.getStorageSync(SESSION_KEY)
    return v || null
  } catch {
    return null
  }
}

export function setSession(session: AuthSession | null) {
  if (!session) {
    wx.removeStorageSync(SESSION_KEY)
  } else {
    wx.setStorageSync(SESSION_KEY, session)
  }
}

export function clearSession() {
  setSession(null)
}

export function isLoggedIn(): boolean {
  const s = getSession()
  if (!s) return false
  if (s.expires_at && s.expires_at * 1000 < Date.now() + 30 * 1000) return false
  return !!s.access_token
}

export function currentUserId(): string | null {
  return getSession()?.user?.id ?? null
}

export function currentUser() {
  return getSession()?.user ?? null
}

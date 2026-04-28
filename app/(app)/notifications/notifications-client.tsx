'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Notification } from '@/lib/types'
import Link from 'next/link'

const TYPE_ICONS: Record<string, React.ReactNode> = {
  new_request: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="oklch(0.55 0.22 264)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="12" y1="18" x2="12" y2="12" /><line x1="9" y1="15" x2="15" y2="15" />
    </svg>
  ),
  request_accepted: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="oklch(0.67 0.18 165)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  ),
  request_rejected: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="oklch(0.59 0.22 27)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" />
    </svg>
  ),
}

interface NotificationsClientProps {
  notifications: Notification[]
  userId: string
}

export default function NotificationsClient({ notifications, userId }: NotificationsClientProps) {
  const [items, setItems] = useState(notifications)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  const router = useRouter()
  const supabase = createClient()

  async function markAllRead() {
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false)
    setItems(prev => prev.map(n => ({ ...n, is_read: true })))
    router.refresh()
  }

  async function markRead(id: string) {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id)
    setItems(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
    router.refresh()
  }

  async function handleSignOut() {
    setIsSigningOut(true)
    setSignOutError('')

    const { error } = await supabase.auth.signOut()
    if (error) {
      setSignOutError('退出登录失败，请稍后重试')
      setIsSigningOut(false)
      return
    }

    router.replace('/auth/login')
    router.refresh()
  }

  const unreadCount = items.filter(n => !n.is_read).length

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-muted-foreground">
          {unreadCount > 0 ? `${unreadCount} 条未读` : '所有通知已读'}
        </span>
        <div className="flex items-center gap-3">
          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              className="text-sm font-medium text-primary hover:underline"
            >
              全部标为已读
            </button>
          )}
          <button
            onClick={handleSignOut}
            disabled={isSigningOut}
            className="text-sm font-medium text-destructive hover:underline disabled:pointer-events-none disabled:opacity-60"
          >
            {isSigningOut ? '退出中...' : '退出登录'}
          </button>
        </div>
      </div>

      {signOutError && (
        <p className="rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-2 text-sm text-destructive">
          {signOutError}
        </p>
      )}

      {items.length === 0 ? (
        <div className="bg-card rounded-2xl border border-border p-16 text-center">
          <div className="w-12 h-12 rounded-xl bg-muted mx-auto mb-3 flex items-center justify-center">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="oklch(0.52 0.02 240)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
          </div>
          <p className="font-semibold text-foreground">暂无通知</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {items.map(n => (
            <NotificationItem key={n.id} notification={n} onRead={() => markRead(n.id)} />
          ))}
        </div>
      )}
    </div>
  )
}

function NotificationItem({ notification: n, onRead }: { notification: Notification; onRead: () => void }) {
  const href = n.request_id
    ? `/requests?${n.type === 'new_request' ? 'tab=received' : 'tab=sent'}`
    : '/requests'

  const timeStr = new Date(n.created_at).toLocaleString('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <Link
      href={href}
      onClick={onRead}
      className={`flex items-start gap-4 p-4 rounded-2xl border transition-colors hover:bg-muted/50 ${
        n.is_read ? 'bg-card border-border' : 'bg-secondary border-primary/20'
      }`}
    >
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
        n.is_read ? 'bg-muted' : 'bg-card'
      }`}>
        {TYPE_ICONS[n.type] ?? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="oklch(0.52 0.02 240)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className={`text-sm font-semibold leading-snug ${n.is_read ? 'text-foreground' : 'text-primary'}`}>
            {n.title}
          </p>
          {!n.is_read && <span className="w-2 h-2 rounded-full bg-primary shrink-0 mt-1" />}
        </div>
        {n.body && <p className="text-sm text-muted-foreground mt-0.5 leading-relaxed">{n.body}</p>}
        <p className="text-xs text-muted-foreground mt-1">{timeStr}</p>
      </div>
    </Link>
  )
}

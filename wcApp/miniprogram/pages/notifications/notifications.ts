import {
  listMyNotifications,
  markAllRead,
  markAsRead,
} from '../../services/notifications'
import { signOut } from '../../services/auth'
import {
  currentUser,
  currentUserId,
  isLoggedIn,
} from '../../utils/storage'
import { formatDateTime } from '../../utils/format'
import type { Notification } from '../../types/index'

interface DisplayItem extends Notification {
  time_str: string
  icon_text: string
  icon_class: string
}

const ICONS: Record<string, { text: string; cls: string }> = {
  new_request: { text: '✉', cls: 'notice-icon-primary' },
  request_accepted: { text: '✓', cls: 'notice-icon-success' },
  request_rejected: { text: '×', cls: 'notice-icon-danger' },
}

Page({
  data: {
    items: [] as DisplayItem[],
    user: null as ReturnType<typeof currentUser> | null,
    user_initial: '',
    unreadCount: 0,
    loading: true,
    signingOut: false,
  },

  onShow() {
    this.loadAll()
  },

  async onPullDownRefresh() {
    await this.loadAll()
    wx.stopPullDownRefresh()
  },

  async loadAll() {
    const user = currentUser()
    if (!user || !isLoggedIn()) {
      this.setData({ user: null, items: [], unreadCount: 0, loading: false })
      return
    }
    this.setData({
      user,
      user_initial: (user.user_metadata?.name || user.email)[0]?.toUpperCase() ?? '?',
      loading: true,
    })
    const uid = currentUserId()!
    const { data } = await listMyNotifications(uid)
    const items = (data || []).map((n) => {
      const ic = ICONS[n.type] || { text: '🔔', cls: '' }
      return {
        ...n,
        time_str: formatDateTime(n.created_at),
        icon_text: ic.text,
        icon_class: ic.cls,
      }
    }) as DisplayItem[]
    this.setData({
      items,
      unreadCount: items.filter((n) => !n.is_read).length,
      loading: false,
    })
  },

  async onMarkAll() {
    const uid = currentUserId()
    if (!uid) return
    await markAllRead(uid)
    this.setData({
      items: this.data.items.map((n) => ({ ...n, is_read: true })),
      unreadCount: 0,
    })
  },

  async onItemTap(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    const type = e.currentTarget.dataset.type as string

    const item = this.data.items.find((n) => n.id === id)
    if (item && !item.is_read) {
      await markAsRead(id)
      this.setData({
        items: this.data.items.map((n) =>
          n.id === id ? { ...n, is_read: true } : n
        ),
        unreadCount: Math.max(0, this.data.unreadCount - 1),
      })
    }

    // 跳转到对应 tab
    const initialTab = type === 'new_request' ? 'received' : 'sent'
    wx.setStorageSync('requests_initial_tab', initialTab)
    wx.switchTab({ url: '/pages/requests/requests' })
  },

  async onSignOut() {
    const confirm = await new Promise<boolean>((r) =>
      wx.showModal({
        title: '退出登录',
        content: '确定要退出当前账号吗？',
        success: (res) => r(res.confirm),
        fail: () => r(false),
      })
    )
    if (!confirm) return
    this.setData({ signingOut: true })
    await signOut()
    wx.showToast({ title: '已退出', icon: 'success' })
    this.setData({
      signingOut: false,
      user: null,
      items: [],
      unreadCount: 0,
    })
    setTimeout(() => wx.redirectTo({ url: '/pages/login/login' }), 300)
  },

  goLogin() {
    wx.navigateTo({ url: '/pages/login/login' })
  },
})

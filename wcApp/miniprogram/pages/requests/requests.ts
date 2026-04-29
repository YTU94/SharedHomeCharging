import {
  listSentRequests,
  listReceivedRequests,
  cancelRequest,
  actOnRequest,
} from '../../services/requests'
import { currentUserId } from '../../utils/storage'
import { requireLogin } from '../../utils/auth-guard'
import { formatDateTime, formatTime, STATUS_LABEL, STATUS_TAG_CLASS } from '../../utils/format'
import type { RentalRequest, Profile, Charger } from '../../types/index'

interface DisplayBase extends RentalRequest {
  start_str: string
  end_str: string
  status_label: string
  status_class: string
}
interface SentItem extends DisplayBase {
  charger: Charger
  owner: Profile
}
interface ReceivedItem extends DisplayBase {
  charger: Charger
  renter: Profile
  renter_initial: string
}

function decorate(r: RentalRequest) {
  return {
    ...r,
    start_str: formatDateTime(r.start_time),
    end_str: formatTime(r.end_time),
    status_label: STATUS_LABEL[r.status],
    status_class: STATUS_TAG_CLASS[r.status],
  }
}

Page({
  data: {
    tab: 'sent' as 'sent' | 'received',
    sentList: [] as SentItem[],
    receivedList: [] as ReceivedItem[],
    pendingReceived: 0,
    loading: true,
    /** 是否正在撤销 */
    cancelling: {} as Record<string, boolean>,
    /** 接受/拒绝中 */
    acting: {} as Record<string, boolean>,
    /** 回复输入草稿 */
    replies: {} as Record<string, string>,
  },

  onShow() {
    if (!requireLogin()) return

    // 来自 share 页的传参
    const initialTab = wx.getStorageSync('requests_initial_tab')
    if (initialTab === 'received') {
      this.setData({ tab: 'received' })
      wx.removeStorageSync('requests_initial_tab')
    }
    // charger 过滤参数会在 load 时读取
    this.load()
  },

  async onPullDownRefresh() {
    await this.load()
    wx.stopPullDownRefresh()
  },

  switchTab(e: WechatMiniprogram.TouchEvent) {
    const tab = (e.currentTarget.dataset as any).tab as 'sent' | 'received'
    this.setData({ tab })
  },

  async load() {
    const uid = currentUserId()
    if (!uid) return
    this.setData({ loading: true })

    const chargerFilter = wx.getStorageSync('requests_filter_charger') as string
    if (chargerFilter) wx.removeStorageSync('requests_filter_charger')

    const [sentRes, recvRes] = await Promise.all([
      listSentRequests(uid),
      listReceivedRequests(uid, { chargerId: chargerFilter || undefined }),
    ])

    const sent = (sentRes.data || []).map(decorate) as SentItem[]
    const recv = (recvRes.data || []).map((r) => {
      const item = decorate(r) as ReceivedItem
      item.renter_initial = r.renter?.name?.[0] ?? '?'
      return item
    }) as ReceivedItem[]

    this.setData({
      sentList: sent,
      receivedList: recv,
      pendingReceived: recv.filter((r) => r.status === 'pending').length,
      loading: false,
    })
  },

  async onCancel(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    const confirm = await new Promise<boolean>((r) =>
      wx.showModal({
        title: '撤销申请',
        content: '撤销后无法恢复，确定要撤销吗？',
        success: (res) => r(res.confirm),
        fail: () => r(false),
      })
    )
    if (!confirm) return

    this.setData({ cancelling: { ...this.data.cancelling, [id]: true } })
    const { error } = await cancelRequest(id)
    if (error) {
      wx.showToast({ title: error.message, icon: 'none' })
    } else {
      this.setData({
        sentList: this.data.sentList.map((r) =>
          r.id === id
            ? { ...r, status: 'cancelled', status_label: STATUS_LABEL.cancelled, status_class: STATUS_TAG_CLASS.cancelled }
            : r
        ),
      })
    }
    this.setData({ cancelling: { ...this.data.cancelling, [id]: false } })
  },

  onReplyInput(e: WechatMiniprogram.Input) {
    const id = (e.currentTarget.dataset as any).id as string
    this.setData({ replies: { ...this.data.replies, [id]: e.detail.value } })
  },

  onReject(e: WechatMiniprogram.TouchEvent) {
    this.handleAct(e, 'rejected')
  },
  onAccept(e: WechatMiniprogram.TouchEvent) {
    this.handleAct(e, 'accepted')
  },

  async handleAct(
    e: WechatMiniprogram.TouchEvent,
    status: 'accepted' | 'rejected'
  ) {
    const id = e.currentTarget.dataset.id as string
    const item = this.data.receivedList.find((r) => r.id === id)
    if (!item) return
    const reply = this.data.replies[id] || ''

    this.setData({ acting: { ...this.data.acting, [id]: true } })
    const { error } = await actOnRequest({
      id,
      status,
      reply,
      renter_id: item.renter_id,
      brand: item.charger?.brand || '',
    })

    if (error) {
      wx.showToast({ title: error.message, icon: 'none' })
    } else {
      this.setData({
        receivedList: this.data.receivedList.map((r) =>
          r.id === id
            ? { ...r, status, reply, status_label: STATUS_LABEL[status], status_class: STATUS_TAG_CLASS[status] }
            : r
        ),
        pendingReceived: this.data.pendingReceived - 1,
      })
    }
    this.setData({ acting: { ...this.data.acting, [id]: false } })
  },
})

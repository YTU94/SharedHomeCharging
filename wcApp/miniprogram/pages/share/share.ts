import { listMyChargers, toggleSharing } from '../../services/chargers'
import { currentUserId } from '../../utils/storage'
import { requireLogin } from '../../utils/auth-guard'
import { totalRate } from '../../utils/format'
import type { Charger } from '../../types/index'

interface CardItem extends Charger {
  total_rate: string
}

Page({
  data: {
    list: [] as CardItem[],
    loading: true,
  },

  onShow() {
    if (!requireLogin()) return
    this.load()
  },

  async onPullDownRefresh() {
    await this.load()
    wx.stopPullDownRefresh()
  },

  async load() {
    const uid = currentUserId()
    if (!uid) return
    this.setData({ loading: true })
    const { data } = await listMyChargers(uid)
    const list = (data || []).map((c) => ({
      ...c,
      total_rate: totalRate(c.electricity_price, c.service_fee).toFixed(3),
    })) as CardItem[]
    this.setData({ list, loading: false })
  },

  async onToggle(e: WechatMiniprogram.SwitchChange & { currentTarget: { dataset: any } }) {
    const id = e.currentTarget.dataset.id as string
    const next = e.detail.value
    const { error } = await toggleSharing(id, next)
    if (error) {
      wx.showToast({ title: error.message, icon: 'none' })
      this.load()
      return
    }
    this.setData({
      list: this.data.list.map((c) =>
        c.id === id ? { ...c, is_shared: next } : c
      ),
    })
  },

  goNew() {
    wx.navigateTo({ url: '/pages/charger-form/form' })
  },

  goEdit(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    wx.navigateTo({ url: `/pages/charger-form/form?id=${id}` })
  },

  goRequests(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    wx.switchTab({ url: '/pages/requests/requests' })
    // 用 storage 传参，requests 页 onShow 时读取并清空
    wx.setStorageSync('requests_filter_charger', id)
    wx.setStorageSync('requests_initial_tab', 'received')
  },
})

import { getCharger } from '../../services/chargers'
import { createRentalRequest } from '../../services/requests'
import { totalRate, pad2 } from '../../utils/format'
import { currentUserId, isLoggedIn } from '../../utils/storage'
import type { Charger, Profile } from '../../types/index'

function tomorrow() {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return d
}

function dateStr(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

Page({
  data: {
    chargerId: '',
    charger: null as (Charger & { owner?: Profile }) | null,
    total_rate: '0.000',
    owner_initial: '?',
    loading: true,
    isOwner: false,
    loggedIn: false,

    startDate: '',
    startTime: '08:00',
    endDate: '',
    endTime: '12:00',
    estimatedKwh: 20,

    cost_elec: '0.00',
    cost_service: '0.00',
    cost_total: '0.00',

    message: '',
    submitting: false,
    error: '',
  },

  onLoad(query: Record<string, string>) {
    const id = query.id || ''
    const t = tomorrow()
    this.setData({
      chargerId: id,
      startDate: dateStr(t),
      endDate: dateStr(t),
      loggedIn: isLoggedIn(),
    })
    this.loadDetail()
  },

  async loadDetail() {
    this.setData({ loading: true })
    const { data, error } = await getCharger(this.data.chargerId)
    if (error || !data) {
      this.setData({ charger: null, loading: false })
      return
    }
    const c = data as Charger & { owner?: Profile }
    const tr = totalRate(c.electricity_price, c.service_fee).toFixed(3)
    const uid = currentUserId()
    this.setData({
      charger: c,
      total_rate: tr,
      owner_initial: c.owner?.name?.[0] ?? '?',
      isOwner: !!uid && uid === c.owner_id,
      loading: false,
    })
    this.recomputeCost()
  },

  recomputeCost() {
    const c = this.data.charger
    if (!c) return
    const kwh = Number(this.data.estimatedKwh) || 0
    const elec = (kwh * c.electricity_price).toFixed(2)
    const service = (kwh * c.service_fee).toFixed(2)
    const total = (kwh * (c.electricity_price + c.service_fee)).toFixed(2)
    this.setData({ cost_elec: elec, cost_service: service, cost_total: total })
  },

  onStartDate(e: WechatMiniprogram.PickerChange) {
    this.setData({ startDate: String(e.detail.value), error: '' })
  },
  onStartTime(e: WechatMiniprogram.PickerChange) {
    this.setData({ startTime: String(e.detail.value), error: '' })
  },
  onEndDate(e: WechatMiniprogram.PickerChange) {
    this.setData({ endDate: String(e.detail.value), error: '' })
  },
  onEndTime(e: WechatMiniprogram.PickerChange) {
    this.setData({ endTime: String(e.detail.value), error: '' })
  },
  onKwh(e: WechatMiniprogram.Input) {
    const v = Math.max(1, Math.min(200, Number(e.detail.value) || 0))
    this.setData({ estimatedKwh: v })
    this.recomputeCost()
  },
  onMessage(e: WechatMiniprogram.Input) {
    this.setData({ message: e.detail.value })
  },

  goLogin() {
    wx.navigateTo({ url: '/pages/login/login' })
  },

  async onSubmit() {
    const c = this.data.charger
    if (!c) return
    const uid = currentUserId()
    if (!uid) {
      this.goLogin()
      return
    }

    const startISO = new Date(
      `${this.data.startDate}T${this.data.startTime}:00`
    ).toISOString()
    const endISO = new Date(
      `${this.data.endDate}T${this.data.endTime}:00`
    ).toISOString()

    if (new Date(endISO) <= new Date(startISO)) {
      this.setData({ error: '结束时间必须晚于开始时间' })
      return
    }

    this.setData({ submitting: true, error: '' })
    const { request, error } = await createRentalRequest({
      charger_id: c.id,
      renter_id: uid,
      owner_id: c.owner_id,
      start_time: startISO,
      end_time: endISO,
      estimated_kwh: this.data.estimatedKwh,
      estimated_cost: Number(this.data.cost_total),
      message: this.data.message,
      brand: c.brand,
    })

    if (error || !request) {
      this.setData({
        submitting: false,
        error: error?.message || '提交失败，请稍后重试',
      })
      return
    }

    wx.showToast({ title: '申请已提交', icon: 'success' })
    setTimeout(() => {
      wx.setStorageSync('requests_initial_tab', 'sent')
      wx.switchTab({ url: '/pages/requests/requests' })
    }, 600)
  },
})

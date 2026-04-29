import {
  getMyCharger,
  createCharger,
  updateCharger,
} from '../../services/chargers'
import { currentUserId } from '../../utils/storage'
import { requireLogin } from '../../utils/auth-guard'
import { totalRate } from '../../utils/format'
import type { AvailableSlot, Charger } from '../../types/index'

const BRANDS = [
  '特来电',
  '星星充电',
  '小鹏充电',
  '华为充电',
  '比亚迪',
  '国家电网',
  'ABB',
  '盛弘电气',
  '其他',
]
const CONNECTORS = ['国标AC', '国标DC', 'Type-2', 'CCS', 'CHAdeMO']
const POWERS = [3.3, 6.6, 7, 11, 22, 40, 60, 80, 120]
const DAYS = ['每天', '周一', '周二', '周三', '周四', '周五', '周六', '周日']

interface SlotState {
  dayIndex: number
  start: string
  end: string
}

Page({
  data: {
    isEdit: false,
    chargerId: '',
    brands: BRANDS,
    connectors: CONNECTORS,
    powers: POWERS,
    days: DAYS,

    brandIndex: 0,
    connectorIndex: 0,
    powerIndex: 2, // 默认 7 kW

    form: {
      location_desc: '',
      parking_number: '',
      electricity_price: 0.6,
      service_fee: 0.25,
      description: '',
      is_shared: false,
    },

    slots: [{ dayIndex: 0, start: '08:00', end: '22:00' }] as SlotState[],

    total_rate: '0.850',

    saving: false,
    error: '',
  },

  onLoad(query: Record<string, string>) {
    if (!requireLogin()) return
    const id = query.id || ''
    if (id) {
      this.setData({ isEdit: true, chargerId: id })
      wx.setNavigationBarTitle({ title: '编辑家充' })
      this.loadCharger(id)
    } else {
      this.recomputeRate()
    }
  },

  async loadCharger(id: string) {
    const uid = currentUserId()
    if (!uid) return
    const { data, error } = await getMyCharger(id, uid)
    if (error || !data) {
      wx.showToast({ title: '加载失败', icon: 'none' })
      return
    }
    const c = data as Charger
    const slots: SlotState[] = (c.available_slots?.length
      ? c.available_slots
      : [{ day: '每天', start: '08:00', end: '22:00' }]
    ).map((s) => ({
      dayIndex: Math.max(0, DAYS.indexOf(s.day)),
      start: s.start,
      end: s.end,
    }))

    this.setData({
      brandIndex: Math.max(0, BRANDS.indexOf(c.brand)),
      connectorIndex: Math.max(0, CONNECTORS.indexOf(c.connector_type)),
      powerIndex: Math.max(0, POWERS.indexOf(c.power_kw)),
      form: {
        location_desc: c.location_desc,
        parking_number: c.parking_number,
        electricity_price: c.electricity_price,
        service_fee: c.service_fee,
        description: c.description,
        is_shared: c.is_shared,
      },
      slots,
    })
    this.recomputeRate()
  },

  recomputeRate() {
    const r = totalRate(
      Number(this.data.form.electricity_price) || 0,
      Number(this.data.form.service_fee) || 0
    ).toFixed(3)
    this.setData({ total_rate: r })
  },

  onField(e: WechatMiniprogram.Input) {
    const key = (e.currentTarget.dataset as any).key as keyof typeof this.data.form
    let value: any = e.detail.value
    if (key === 'electricity_price' || key === 'service_fee') {
      value = Number(value) || 0
    }
    this.setData({ form: { ...this.data.form, [key]: value }, error: '' })
    if (key === 'electricity_price' || key === 'service_fee') this.recomputeRate()
  },

  onBrand(e: WechatMiniprogram.PickerChange) {
    this.setData({ brandIndex: Number(e.detail.value) })
  },
  onConnector(e: WechatMiniprogram.PickerChange) {
    this.setData({ connectorIndex: Number(e.detail.value) })
  },
  onPower(e: WechatMiniprogram.PickerChange) {
    this.setData({ powerIndex: Number(e.detail.value) })
  },

  onShareToggle(e: WechatMiniprogram.SwitchChange) {
    this.setData({ form: { ...this.data.form, is_shared: e.detail.value } })
  },

  addSlot() {
    this.setData({
      slots: [...this.data.slots, { dayIndex: 0, start: '08:00', end: '22:00' }],
    })
  },
  removeSlot(e: WechatMiniprogram.TouchEvent) {
    const i = Number((e.currentTarget.dataset as any).i)
    this.setData({ slots: this.data.slots.filter((_, idx) => idx !== i) })
  },
  onSlotDay(e: WechatMiniprogram.PickerChange) {
    const i = Number((e.currentTarget.dataset as any).i)
    const slots = this.data.slots.slice()
    slots[i] = { ...slots[i], dayIndex: Number(e.detail.value) }
    this.setData({ slots })
  },
  onSlotStart(e: WechatMiniprogram.PickerChange) {
    const i = Number((e.currentTarget.dataset as any).i)
    const slots = this.data.slots.slice()
    slots[i] = { ...slots[i], start: String(e.detail.value) }
    this.setData({ slots })
  },
  onSlotEnd(e: WechatMiniprogram.PickerChange) {
    const i = Number((e.currentTarget.dataset as any).i)
    const slots = this.data.slots.slice()
    slots[i] = { ...slots[i], end: String(e.detail.value) }
    this.setData({ slots })
  },

  onCancel() {
    wx.navigateBack({ delta: 1 })
  },

  async onSubmit() {
    const uid = currentUserId()
    if (!uid) {
      wx.navigateTo({ url: '/pages/login/login' })
      return
    }
    if (!this.data.form.location_desc) {
      this.setData({ error: '请填写地址描述' })
      return
    }

    const slots: AvailableSlot[] = this.data.slots.map((s) => ({
      day: DAYS[s.dayIndex],
      start: s.start,
      end: s.end,
    }))

    const payload = {
      ...this.data.form,
      brand: BRANDS[this.data.brandIndex],
      connector_type: CONNECTORS[this.data.connectorIndex],
      power_kw: POWERS[this.data.powerIndex],
      electricity_price: Number(this.data.form.electricity_price),
      service_fee: Number(this.data.form.service_fee),
      available_slots: slots,
      owner_id: uid,
    }

    this.setData({ saving: true, error: '' })
    const { error } = this.data.isEdit
      ? await updateCharger(this.data.chargerId, payload)
      : await createCharger(payload)

    if (error) {
      this.setData({ saving: false, error: error.message })
      return
    }

    wx.showToast({
      title: this.data.isEdit ? '已保存' : '发布成功',
      icon: 'success',
    })
    setTimeout(() => {
      wx.navigateBack({ delta: 1 })
    }, 500)
  },
})

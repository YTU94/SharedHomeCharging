import { listSharedChargers } from '../../services/chargers'
import { totalRate } from '../../utils/format'
import type { Charger, Profile } from '../../types/index'

interface RentItem extends Charger {
  total_rate: string
  owner_initial: string
  owner_name: string
}

const DAYS = ['不限', '每天', '周一', '周二', '周三', '周四', '周五', '周六', '周日']

Page({
  data: {
    rawList: [] as RentItem[],
    filtered: [] as RentItem[],
    brandOptions: ['全部品牌'] as string[],
    brandIndex: 0,
    dayOptions: DAYS,
    dayIndex: 0,
    loading: true,
  },

  onShow() {
    this.load()
  },

  async onPullDownRefresh() {
    await this.load()
    wx.stopPullDownRefresh()
  },

  async load() {
    this.setData({ loading: true })
    const { data } = await listSharedChargers()
    const list = (data || []).map((c) => {
      const owner = (c.owner as Profile | undefined) || undefined
      return {
        ...c,
        total_rate: totalRate(c.electricity_price, c.service_fee).toFixed(3),
        owner_initial: owner?.name?.[0] ?? '?',
        owner_name: owner?.name ?? '车主',
      }
    }) as RentItem[]

    const brands = Array.from(new Set(list.map((c) => c.brand))).sort()
    this.setData({
      rawList: list,
      brandOptions: ['全部品牌', ...brands],
      loading: false,
    })
    this.applyFilter()
  },

  onBrandChange(e: WechatMiniprogram.PickerChange) {
    this.setData({ brandIndex: Number(e.detail.value) })
    this.applyFilter()
  },
  onDayChange(e: WechatMiniprogram.PickerChange) {
    this.setData({ dayIndex: Number(e.detail.value) })
    this.applyFilter()
  },
  resetFilter() {
    this.setData({ brandIndex: 0, dayIndex: 0 })
    this.applyFilter()
  },

  applyFilter() {
    const { rawList, brandIndex, dayIndex, brandOptions, dayOptions } = this.data
    const brand = brandIndex > 0 ? brandOptions[brandIndex] : ''
    const day = dayIndex > 0 ? dayOptions[dayIndex] : ''
    let list = rawList
    if (brand) list = list.filter((c) => c.brand === brand)
    if (day) {
      list = list.filter((c) =>
        (c.available_slots || []).some(
          (s) => s.day === day || s.day === '每天'
        )
      )
    }
    this.setData({ filtered: list })
  },

  goDetail(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string
    wx.navigateTo({ url: `/pages/charger-detail/detail?id=${id}` })
  },
})

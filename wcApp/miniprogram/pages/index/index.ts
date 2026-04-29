import { countSharedChargers } from '../../services/chargers'

Page({
  data: {
    chargerCount: 0,
  },

  onShow() {
    this.loadCount()
  },

  async onPullDownRefresh() {
    await this.loadCount()
    wx.stopPullDownRefresh()
  },

  async loadCount() {
    const c = await countSharedChargers()
    this.setData({ chargerCount: c })
  },

  goShare() {
    wx.switchTab({ url: '/pages/share/share' })
  },

  goRent() {
    wx.switchTab({ url: '/pages/rent/rent' })
  },
})

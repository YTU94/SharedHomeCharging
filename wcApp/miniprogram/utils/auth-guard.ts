import { isLoggedIn } from './storage'

/**
 * 在 onShow 时调用：未登录则跳转登录页，并返回 false 让调用方阻止后续请求。
 * 受保护页：share / requests / notifications / charger-form / 详情中的「申请租用」操作
 */
export function requireLogin(): boolean {
  if (isLoggedIn()) return true
  wx.showToast({ title: '请先登录', icon: 'none' })
  setTimeout(() => {
    wx.navigateTo({ url: '/pages/login/login' })
  }, 200)
  return false
}

import { signIn } from '../../services/auth'

Page({
  data: {
    email: '',
    password: '',
    error: '',
    loading: false,
  },

  onEmail(e: WechatMiniprogram.Input) {
    this.setData({ email: e.detail.value, error: '' })
  },
  onPassword(e: WechatMiniprogram.Input) {
    this.setData({ password: e.detail.value, error: '' })
  },

  async onSubmit() {
    const { email, password } = this.data
    if (!email || !password) {
      this.setData({ error: '请输入邮箱和密码' })
      return
    }
    this.setData({ loading: true, error: '' })
    const { session, error } = await signIn(email.trim(), password)
    if (error || !session) {
      this.setData({ loading: false, error: error?.message || '登录失败' })
      return
    }
    wx.showToast({ title: '登录成功', icon: 'success' })
    setTimeout(() => {
      wx.switchTab({ url: '/pages/index/index' })
    }, 300)
  },

  goRegister() {
    wx.navigateTo({ url: '/pages/register/register' })
  },
})

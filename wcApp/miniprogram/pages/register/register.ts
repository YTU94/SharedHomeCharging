import { signUp } from '../../services/auth'

Page({
  data: {
    name: '',
    phone: '',
    email: '',
    password: '',
    error: '',
    loading: false,
    success: false,
    successHint: '',
  },

  onField(e: WechatMiniprogram.Input) {
    const key = (e.currentTarget.dataset as any).key as string
    this.setData({ [key]: e.detail.value, error: '' } as any)
  },

  async onSubmit() {
    const { name, phone, email, password } = this.data
    if (!name || !phone || !email || !password) {
      this.setData({ error: '请填写所有字段' })
      return
    }
    if (password.length < 6) {
      this.setData({ error: '密码至少 6 位' })
      return
    }
    this.setData({ loading: true, error: '' })
    const { session, error } = await signUp({
      email: email.trim(),
      password,
      name,
      phone,
    })
    if (error) {
      this.setData({ loading: false, error: error.message })
      return
    }
    if (session) {
      wx.showToast({ title: '注册成功', icon: 'success' })
      setTimeout(() => wx.switchTab({ url: '/pages/index/index' }), 300)
    } else {
      // 邮箱确认流程
      this.setData({
        loading: false,
        success: true,
        successHint:
          '我们已向您的邮箱发送了确认邮件，请点击链接激活后再登录。',
      })
    }
  },

  goLogin() {
    wx.redirectTo({ url: '/pages/login/login' })
  },
})

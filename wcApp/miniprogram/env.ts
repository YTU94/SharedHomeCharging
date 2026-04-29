// 微信小程序无法读取 .env，将 Supabase 公开配置内联在此
// 与 web 端的 NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY 保持一致
// 上线前请把生产域名加入小程序"服务器域名"白名单
export const SUPABASE_URL = ''
export const SUPABASE_ANON_KEY = ''

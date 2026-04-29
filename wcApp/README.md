# 家充共享平台 · 微信小程序

`wcApp/` 是 [SharedHomeCharging](../README.md) 的微信小程序前端版本，能力与 Web 版本对齐：

- 邮箱 + 密码注册 / 登录（与 Web 共用同一个 Supabase Auth）
- 发布家用充电桩、设置可预约时段与电费 / 服务费
- 浏览所有共享中的家充，按品牌、可用时段筛选
- 发起租用申请、车主接受 / 拒绝、租用方撤销
- 申请相关通知中心、退出登录

## 技术栈

- 微信原生小程序 + TypeScript（由微信开发者工具内置编译）
- 通过 Supabase REST (`PostgREST` + `GoTrue`) 直接对接同一份后端，复用 Web 的数据表与 RLS 策略
- 状态管理：`wx.setStorageSync` 持久化登录态，页面级 `Page({ data })`

## 目录结构

```text
wcApp/
├── project.config.json          # 小程序项目配置
├── project.private.config.json
├── tsconfig.json                # 启用 TS，与开发者工具内置编译协作
├── typings/                     # 由开发者工具自动生成 wx 全局类型
└── miniprogram/                 # 小程序运行根目录
    ├── app.ts / app.json / app.wxss / sitemap.json
    ├── env.ts                   # Supabase URL / anon key（需要填写）
    ├── types/                   # 业务类型，与 Web 端 lib/types.ts 对齐
    ├── utils/
    │   ├── storage.ts           # AuthSession 读写
    │   ├── auth-guard.ts        # 受保护页登录态守卫
    │   └── format.ts            # 时间 / 状态 / 费用工具
    ├── services/
    │   ├── supabase.ts          # PostgREST + Auth 通用请求封装
    │   ├── auth.ts              # 注册 / 登录 / 退出 / 刷新 token
    │   ├── chargers.ts
    │   ├── requests.ts
    │   └── notifications.ts
    └── pages/
        ├── index/               # 首页（tabBar）
        ├── share/               # 我的共享（tabBar）
        ├── rent/                # 租用列表（tabBar）
        ├── requests/            # 我的申请（tabBar，发出/收到 双 tab）
        ├── notifications/       # 通知中心 + 退出登录（tabBar）
        ├── login/
        ├── register/
        ├── charger-detail/      # 充电桩详情 + 申请租用
        └── charger-form/        # 发布 / 编辑家充
```

## 快速开始

### 1. 安装微信开发者工具

下载并安装 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html) 稳定版（≥ 1.06）。

### 2. 配置 Supabase 信息

打开 `miniprogram/env.ts`，填入与 Web 端 `.env` 相同的两个值：

```typescript
export const SUPABASE_URL = 'https://<your-project>.supabase.co'
export const SUPABASE_ANON_KEY = '<your anon public key>'
```

> 注：小程序无法读取根目录的 `.env`，因此公开配置内联在源码中；anon key 本身设计为可公开。

### 3. 在开发者工具中导入项目

- 选择 **小程序 / 导入项目**
- 项目目录：`SharedHomeCharging/wcApp`
- AppID：可使用「测试号」，或在微信公众平台申请后填入 `project.config.json` 的 `appid`
- 首次打开后，工具会基于 `tsconfig.json` 自动生成 `typings/wx/index.d.ts`，TS 类型即可全量解析

### 4. 关闭/绕过域名校验（开发期）

小程序请求域名必须在白名单内。开发阶段：

- 在开发者工具右上角 **详情 → 本地设置** 中勾选「不校验合法域名、web-view、TLS 版本及 HTTPS 证书」

正式发布前，需要在 **微信公众平台 → 开发设置 → 服务器域名** 中把 Supabase 域名加入 `request 合法域名`，例如：

```
https://<your-project>.supabase.co
```

### 5. 运行

- 开发者工具左上角 **编译**，会自动调用内置 `tsc`，把 `miniprogram/**/*.ts` 编译为同名 `.js` 后执行
- 模拟器默认进入「首页」，未登录时进入受保护页面（共享 / 申请 / 通知）会被守卫跳转至登录页

## 与 Web 版本的差异

| 能力 | Web | 微信小程序 |
| --- | --- | --- |
| 邮箱注册/登录 | ✅ | ✅ |
| 管理员登录入口 | ✅（环境变量） | ❌（小程序端不暴露管理员凭据；如需可由 Web 端登录） |
| 发布家充 | ✅ | ✅ |
| 编辑家充 / 切换共享 | ✅ | ✅ |
| 浏览/筛选家充 | ✅ | ✅（品牌、可用时段） |
| 提交租用申请 + 费用预估 | ✅ | ✅ |
| 我发出的申请 / 撤销 | ✅ | ✅ |
| 我收到的申请 / 接受 / 拒绝 + 回复 | ✅ | ✅ |
| 通知中心 + 全部已读 + 单条已读 | ✅ | ✅ |
| 退出登录 | ✅ | ✅（在「通知」tab 顶部） |

> 暂未实现的 Web 能力：管理员登录入口（敏感能力，建议保留在 Web 后台）。

## 数据模型

直接复用 Web 端的 [`scripts/001_create_schema.sql`](../scripts/001_create_schema.sql)，包括：

- `profiles`、`chargers`、`rental_requests`、`notifications` 四张表
- 行级安全策略（RLS）：例如 `chargers` 仅允许 owner 修改；`rental_requests` 仅 renter / owner 可读写

小程序与 Web 共用同一份 anon key + RLS 规则，不需要额外的服务端代码。

## 常见问题

### 调用 Supabase 报 401 / token 失效

- 小程序使用本地存储维护 `access_token` 和 `refresh_token`
- 如果 access_token 过期且未刷新，请退出后重新登录；后续可在 `services/supabase.ts` 中接入 `refreshSession()` 自动重试

### 编译报错 `找不到 wx 类型`

- 确认 `wcApp/typings/index.d.ts` 存在，并被 `tsconfig.json` 的 `include` 覆盖
- 在开发者工具中右键项目根目录 → **重新生成 TypeScript 声明文件**，会重新写出 `typings/wx/index.d.ts`

### 时间格式问题

- 表单中使用 `picker mode="date"` + `picker mode="time"` 拼接为本地时间，再用 `new Date().toISOString()` 转 UTC 后写入 Supabase；与 Web 端 `datetime-local` 入库行为一致

## 后续可扩展

- 接入「车位图片」上传：可使用 Supabase Storage，配合 `wx.chooseMedia` + `wx.uploadFile`
- 通知推送：在 `services/notifications.ts` 写入数据库的同时，调用微信「订阅消息」模板下发
- 在小程序原生 TabBar 上叠加未读数（参考 `wx.setTabBarBadge`）

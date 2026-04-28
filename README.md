# SharedHomeCharging

家充共享平台是一个基于 Next.js 和 Supabase 的社区充电桩共享应用。车主可以发布自己的家用充电桩、设置可预约时段和计费方式；租用方可以浏览可用家充、提交租用申请，并在申请通过后获取车主联系方式。

## 功能概览

- **账号体系**：邮箱注册、登录、Supabase Auth 会话管理，以及基于环境变量的管理员登录入口。
- **发布家充**：车主填写位置、车位、品牌、功率、接口类型、电费、服务费和可预约时段。
- **租用家充**：租用方浏览共享中的充电桩，按品牌和日期筛选，并提交预约申请。
- **申请管理**：支持查看我发出的申请、我收到的申请、撤销申请、同意或拒绝申请。
- **费用预估**：按预计充电量、电费和服务费自动计算预估费用。
- **通知中心**：申请创建、通过、拒绝等状态变更会写入通知记录。

## 技术栈

- **Framework**: Next.js 16 App Router
- **Runtime**: React 19
- **Language**: TypeScript
- **Backend**: Supabase Auth + Supabase Database
- **Styling**: Tailwind CSS 4
- **UI**: Radix UI primitives + local UI components
- **Analytics**: Vercel Analytics

## 快速开始

### 1. 安装依赖

```bash
pnpm install
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env`，并填入 Supabase 项目信息：

```bash
cp .env.example .env
```

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL=

ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=123456
```

变量说明：

- `NEXT_PUBLIC_SUPABASE_URL`：Supabase Project URL。
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`：Supabase anon public key。
- `NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL`：本地注册邮件确认后的回跳地址，通常为 `http://localhost:3000/auth/callback`。
- `ADMIN_EMAIL` / `ADMIN_PASSWORD`：管理员登录凭据；对应用户仍需要先存在于 Supabase Auth 中。

### 3. 启动开发服务器

```bash
pnpm dev
```

打开 `http://localhost:3000` 访问应用。

## Supabase 数据模型

当前应用代码依赖以下表结构：

### `profiles`

用户资料表，用于展示姓名、手机号和头像。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `uuid` | 用户 ID，通常关联 `auth.users.id` |
| `name` | `text` | 用户姓名 |
| `phone` | `text` | 手机号 |
| `avatar_url` | `text` | 头像地址，可为空 |
| `created_at` | `timestamp` | 创建时间 |

### `chargers`

充电桩发布信息。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `uuid` | 充电桩 ID |
| `owner_id` | `uuid` | 车主用户 ID |
| `location_desc` | `text` | 地址描述 |
| `parking_number` | `text` | 车位号 |
| `brand` | `text` | 品牌 |
| `power_kw` | `numeric` | 功率，单位 kW |
| `connector_type` | `text` | 接口类型 |
| `electricity_price` | `numeric` | 电费，元/度 |
| `service_fee` | `numeric` | 服务费，元/度 |
| `available_slots` | `jsonb` | 可预约时段数组 |
| `images` | `text[]` | 图片地址数组 |
| `is_shared` | `boolean` | 是否开启共享 |
| `description` | `text` | 补充说明 |
| `created_at` | `timestamp` | 创建时间 |
| `updated_at` | `timestamp` | 更新时间 |

### `rental_requests`

租用申请表。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `uuid` | 申请 ID |
| `charger_id` | `uuid` | 充电桩 ID |
| `renter_id` | `uuid` | 租用方用户 ID |
| `owner_id` | `uuid` | 车主用户 ID |
| `start_time` | `timestamp` | 开始时间 |
| `end_time` | `timestamp` | 结束时间 |
| `estimated_kwh` | `numeric` | 预计充电量 |
| `estimated_cost` | `numeric` | 预计费用 |
| `actual_kwh` | `numeric` | 实际充电量，可为空 |
| `actual_cost` | `numeric` | 实际费用，可为空 |
| `status` | `text` | `pending`、`accepted`、`rejected`、`cancelled` 或 `completed` |
| `message` | `text` | 租用方留言 |
| `reply` | `text` | 车主回复 |
| `created_at` | `timestamp` | 创建时间 |
| `updated_at` | `timestamp` | 更新时间 |

### `notifications`

申请相关通知。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `uuid` | 通知 ID |
| `user_id` | `uuid` | 接收通知的用户 ID |
| `request_id` | `uuid` | 关联申请 ID，可为空 |
| `type` | `text` | 通知类型 |
| `title` | `text` | 通知标题 |
| `body` | `text` | 通知内容 |
| `is_read` | `boolean` | 是否已读 |
| `created_at` | `timestamp` | 创建时间 |

## 常用脚本

```bash
pnpm dev      # 启动本地开发服务器
pnpm build    # 生产构建
pnpm start    # 启动生产服务
pnpm lint     # 运行 ESLint
```

## 目录结构

```text
app/
  (app)/              # 登录后的主应用页面
  auth/               # 登录、注册、回调和管理员登录路由
components/
  ui/                 # 通用 UI 组件
lib/
  supabase/           # Supabase browser/server/middleware client
  types.ts            # 业务数据类型
```

## 开发注意事项

- 受保护页面包括 `/share`、`/rent`、`/requests`、`/notifications` 和 `/profile`，未登录用户会被中间件重定向到登录页。
- 注册时会把 `name` 和 `phone` 写入 Supabase Auth metadata；如需自动同步到 `profiles` 表，建议在 Supabase 中配置触发器或注册后的资料创建流程。
- 管理员登录接口只校验环境变量中的账号密码，并通过 Supabase Auth 建立真实会话；请勿在生产环境使用弱密码。
- `.env` 包含敏感配置，请不要提交到版本库。

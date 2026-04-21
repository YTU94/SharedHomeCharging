-- ============================================================
-- 家充共享系统 - 数据库 Schema
-- ============================================================

-- ① profiles (扩展 auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name          TEXT NOT NULL DEFAULT '',
  phone         TEXT NOT NULL DEFAULT '',
  avatar_url    TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_all"  ON public.profiles FOR SELECT USING (true);
CREATE POLICY "profiles_insert_own"  ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own"  ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "profiles_delete_own"  ON public.profiles FOR DELETE USING (auth.uid() = id);

-- Trigger: 用户注册后自动创建 profile
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, name, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'phone', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ② chargers (家充信息)
CREATE TABLE IF NOT EXISTS public.chargers (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- 车位信息
  location_desc   TEXT NOT NULL,          -- 地址描述，如：北京市朝阳区XX小区B栋B1-023
  parking_number  TEXT NOT NULL DEFAULT '',

  -- 家充信息
  brand           TEXT NOT NULL,          -- 如：特来电、星星充电、国家电网、华为等
  power_kw        NUMERIC(5,1) NOT NULL,  -- 功率(kW)，如 7.0 / 11.0 / 22.0
  connector_type  TEXT NOT NULL DEFAULT '国标AC',  -- 接口类型

  -- 费用
  electricity_price NUMERIC(5,3) NOT NULL DEFAULT 0.6,  -- 电费 元/度
  service_fee       NUMERIC(5,3) NOT NULL DEFAULT 0.25,  -- 服务费 元/度 (0.2~0.3)

  -- 可预约时间段（JSON数组，每项 { weekday: 0-6, start: "08:00", end: "22:00" }）
  available_slots JSONB NOT NULL DEFAULT '[]',

  -- 图片
  images          JSONB NOT NULL DEFAULT '[]',

  -- 状态
  is_shared       BOOLEAN NOT NULL DEFAULT false,   -- 是否开启共享
  description     TEXT NOT NULL DEFAULT '',

  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.chargers ENABLE ROW LEVEL SECURITY;

-- 所有人可查看已开启共享的家充
CREATE POLICY "chargers_select_shared" ON public.chargers FOR SELECT
  USING (is_shared = true OR auth.uid() = owner_id);

CREATE POLICY "chargers_insert_own" ON public.chargers FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "chargers_update_own" ON public.chargers FOR UPDATE
  USING (auth.uid() = owner_id);

CREATE POLICY "chargers_delete_own" ON public.chargers FOR DELETE
  USING (auth.uid() = owner_id);

-- 自动更新 updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER chargers_updated_at
  BEFORE UPDATE ON public.chargers
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ③ rental_requests (租用申请)
-- status: pending | accepted | rejected | cancelled | completed
CREATE TABLE IF NOT EXISTS public.rental_requests (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  charger_id    UUID NOT NULL REFERENCES public.chargers(id) ON DELETE CASCADE,
  renter_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  owner_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- 预约时间
  start_time    TIMESTAMPTZ NOT NULL,
  end_time      TIMESTAMPTZ NOT NULL,

  -- 预估度数与费用
  estimated_kwh    NUMERIC(6,2),
  estimated_cost   NUMERIC(8,2),

  -- 实际费用（履约完成后填写）
  actual_kwh       NUMERIC(6,2),
  actual_cost      NUMERIC(8,2),

  status        TEXT NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending','accepted','rejected','cancelled','completed')),

  message       TEXT NOT NULL DEFAULT '',   -- 申请留言
  reply         TEXT NOT NULL DEFAULT '',   -- 车主回复

  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.rental_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "requests_select_involved" ON public.rental_requests FOR SELECT
  USING (auth.uid() = renter_id OR auth.uid() = owner_id);

CREATE POLICY "requests_insert_renter" ON public.rental_requests FOR INSERT
  WITH CHECK (auth.uid() = renter_id);

CREATE POLICY "requests_update_involved" ON public.rental_requests FOR UPDATE
  USING (auth.uid() = renter_id OR auth.uid() = owner_id);

CREATE TRIGGER requests_updated_at
  BEFORE UPDATE ON public.rental_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ④ notifications (通知)
CREATE TABLE IF NOT EXISTS public.notifications (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  request_id  UUID REFERENCES public.rental_requests(id) ON DELETE CASCADE,
  type        TEXT NOT NULL,   -- new_request | accepted | rejected | cancelled | completed
  title       TEXT NOT NULL,
  body        TEXT NOT NULL DEFAULT '',
  is_read     BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notifications_select_own" ON public.notifications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "notifications_update_own" ON public.notifications FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "notifications_insert_system" ON public.notifications FOR INSERT
  WITH CHECK (auth.uid() = user_id OR true);  -- server-side inserts allowed

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Charger, AvailableSlot } from '@/lib/types'

const BRANDS = ['特来电', '星星充电', '小鹏充电', '华为充电', '比亚迪', '国家电网', 'ABB', '盛弘电气', '其他']
const CONNECTORS = ['国标AC', '国标DC', 'Type-2', 'CCS', 'CHAdeMO']
const POWERS = [3.3, 6.6, 7, 11, 22, 40, 60, 80, 120]
const DAYS = ['每天', '周一', '周二', '周三', '周四', '周五', '周六', '周日']

interface ChargerFormProps {
  charger?: Charger
  userId: string
}

const defaultSlot: AvailableSlot = { day: '每天', start: '08:00', end: '22:00' }

export default function ChargerForm({ charger, userId }: ChargerFormProps) {
  const router = useRouter()
  const supabase = createClient()
  const isEdit = !!charger

  const [form, setForm] = useState({
    location_desc: charger?.location_desc ?? '',
    parking_number: charger?.parking_number ?? '',
    brand: charger?.brand ?? BRANDS[0],
    power_kw: charger?.power_kw ?? 7,
    connector_type: charger?.connector_type ?? CONNECTORS[0],
    electricity_price: charger?.electricity_price ?? 0.6,
    service_fee: charger?.service_fee ?? 0.25,
    description: charger?.description ?? '',
    is_shared: charger?.is_shared ?? false,
  })
  const [slots, setSlots] = useState<AvailableSlot[]>(
    charger?.available_slots?.length ? charger.available_slots : [defaultSlot]
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function updateSlot(index: number, field: keyof AvailableSlot, value: string) {
    setSlots(prev => prev.map((s, i) => i === index ? { ...s, [field]: value } : s))
  }

  function addSlot() {
    setSlots(prev => [...prev, { ...defaultSlot }])
  }

  function removeSlot(index: number) {
    setSlots(prev => prev.filter((_, i) => i !== index))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSaving(true)

    const payload = {
      ...form,
      power_kw: Number(form.power_kw),
      electricity_price: Number(form.electricity_price),
      service_fee: Number(form.service_fee),
      available_slots: slots,
      owner_id: userId,
    }

    let err
    if (isEdit) {
      const { error: e } = await supabase.from('chargers').update(payload).eq('id', charger!.id)
      err = e
    } else {
      const { error: e } = await supabase.from('chargers').insert(payload)
      err = e
    }

    if (err) {
      setError(err.message)
      setSaving(false)
    } else {
      router.push('/share')
      router.refresh()
    }
  }

  const totalRate = (Number(form.electricity_price) + Number(form.service_fee)).toFixed(3)

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      {/* Location */}
      <section className="bg-card rounded-2xl border border-border p-5 flex flex-col gap-4">
        <h2 className="font-semibold text-foreground">位置信息</h2>
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">地址描述 <span className="text-destructive">*</span></label>
            <input
              required
              value={form.location_desc}
              onChange={e => setForm(f => ({ ...f, location_desc: e.target.value }))}
              placeholder="如：上海市浦东新区xx小区xx号楼地下车库"
              className="h-11 px-3 rounded-xl border border-border bg-input text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">车位号</label>
            <input
              value={form.parking_number}
              onChange={e => setForm(f => ({ ...f, parking_number: e.target.value }))}
              placeholder="如：B1-023"
              className="h-11 px-3 rounded-xl border border-border bg-input text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>
      </section>

      {/* Charger info */}
      <section className="bg-card rounded-2xl border border-border p-5 flex flex-col gap-4">
        <h2 className="font-semibold text-foreground">充电桩信息</h2>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">品牌 <span className="text-destructive">*</span></label>
            <select
              value={form.brand}
              onChange={e => setForm(f => ({ ...f, brand: e.target.value }))}
              className="h-11 px-3 rounded-xl border border-border bg-input text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {BRANDS.map(b => <option key={b}>{b}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">功率 (kW) <span className="text-destructive">*</span></label>
            <select
              value={form.power_kw}
              onChange={e => setForm(f => ({ ...f, power_kw: Number(e.target.value) }))}
              className="h-11 px-3 rounded-xl border border-border bg-input text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {POWERS.map(p => <option key={p} value={p}>{p} kW</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1.5 col-span-2">
            <label className="text-sm font-medium text-foreground">接口类型</label>
            <select
              value={form.connector_type}
              onChange={e => setForm(f => ({ ...f, connector_type: e.target.value }))}
              className="h-11 px-3 rounded-xl border border-border bg-input text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {CONNECTORS.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">电费 (元/度)</label>
            <input
              type="number"
              step="0.001"
              min="0.1"
              max="2"
              value={form.electricity_price}
              onChange={e => setForm(f => ({ ...f, electricity_price: Number(e.target.value) }))}
              className="h-11 px-3 rounded-xl border border-border bg-input text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">服务费 (元/度)</label>
            <input
              type="number"
              step="0.01"
              min="0.2"
              max="0.3"
              value={form.service_fee}
              onChange={e => setForm(f => ({ ...f, service_fee: Number(e.target.value) }))}
              className="h-11 px-3 rounded-xl border border-border bg-input text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>
        <div className="flex items-center gap-2 px-3 py-2 bg-secondary rounded-xl text-sm">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="oklch(0.55 0.22 264)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <span className="text-muted-foreground">综合到手价：<span className="font-semibold text-primary">{totalRate} 元/度</span>（服务费 {form.service_fee} 元/度归您所有）</span>
        </div>
      </section>

      {/* Available slots */}
      <section className="bg-card rounded-2xl border border-border p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-foreground">可预约时段</h2>
          <button
            type="button"
            onClick={addSlot}
            className="text-sm text-primary font-medium hover:underline flex items-center gap-1"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            添加时段
          </button>
        </div>
        <div className="flex flex-col gap-3">
          {slots.map((slot, i) => (
            <div key={i} className="flex items-center gap-2">
              <select
                value={slot.day}
                onChange={e => updateSlot(i, 'day', e.target.value)}
                className="h-10 px-2 rounded-xl border border-border bg-input text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring flex-1"
              >
                {DAYS.map(d => <option key={d}>{d}</option>)}
              </select>
              <input
                type="time"
                value={slot.start}
                onChange={e => updateSlot(i, 'start', e.target.value)}
                className="h-10 px-2 rounded-xl border border-border bg-input text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring w-28"
              />
              <span className="text-muted-foreground text-sm">至</span>
              <input
                type="time"
                value={slot.end}
                onChange={e => updateSlot(i, 'end', e.target.value)}
                className="h-10 px-2 rounded-xl border border-border bg-input text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring w-28"
              />
              {slots.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeSlot(i)}
                  className="p-2 text-muted-foreground hover:text-destructive transition-colors"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6" /><path d="M14 11v6" />
                  </svg>
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Description */}
      <section className="bg-card rounded-2xl border border-border p-5 flex flex-col gap-4">
        <h2 className="font-semibold text-foreground">备注说明</h2>
        <textarea
          value={form.description}
          onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
          placeholder="可以补充说明停车注意事项、进入方式、联系方式等..."
          rows={3}
          className="px-3 py-2.5 rounded-xl border border-border bg-input text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
        />
      </section>

      {/* Share toggle */}
      <section className="bg-card rounded-2xl border border-border p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-semibold text-foreground">立即开启共享</p>
            <p className="text-sm text-muted-foreground mt-0.5">开启后可被其他用户搜索和申请</p>
          </div>
          <button
            type="button"
            onClick={() => setForm(f => ({ ...f, is_shared: !f.is_shared }))}
            className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
              form.is_shared ? 'bg-accent' : 'bg-muted'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                form.is_shared ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </section>

      {error && (
        <p className="text-sm text-destructive bg-destructive/10 px-4 py-3 rounded-xl">{error}</p>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="flex-1 h-11 rounded-xl border border-border text-foreground text-sm font-medium hover:bg-muted transition-colors"
        >
          取消
        </button>
        <button
          type="submit"
          disabled={saving}
          className="flex-1 h-11 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {saving ? '保存中...' : (isEdit ? '保存修改' : '发布家充')}
        </button>
      </div>
    </form>
  )
}

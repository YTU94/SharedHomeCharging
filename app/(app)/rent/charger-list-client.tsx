'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import type { Charger, Profile } from '@/lib/types'

const DAYS = ['每天', '周一', '周二', '周三', '周四', '周五', '周六', '周日']

interface ChargerListClientProps {
  chargers: (Charger & { owner: Profile })[]
  allBrands: string[]
  initialBrand?: string
  initialDay?: string
}

export default function ChargerListClient({ chargers, allBrands, initialBrand, initialDay }: ChargerListClientProps) {
  const [brand, setBrand] = useState(initialBrand ?? '')
  const [day, setDay] = useState(initialDay ?? '')

  const filtered = useMemo(() => {
    let list = chargers
    if (brand) list = list.filter(c => c.brand === brand)
    if (day) list = list.filter(c => c.available_slots?.some(s => s.day === day || s.day === '每天'))
    return list
  }, [chargers, brand, day])

  return (
    <div className="flex flex-col gap-4">
      {/* Filters */}
      <div className="bg-card rounded-2xl border border-border p-4 flex flex-wrap gap-3">
        <div className="flex flex-col gap-1 flex-1 min-w-[140px]">
          <label className="text-xs font-medium text-muted-foreground">品牌筛选</label>
          <select
            value={brand}
            onChange={e => setBrand(e.target.value)}
            className="h-9 px-2 rounded-lg border border-border bg-input text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">全部品牌</option>
            {allBrands.map(b => <option key={b}>{b}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1 flex-1 min-w-[140px]">
          <label className="text-xs font-medium text-muted-foreground">可用时段</label>
          <select
            value={day}
            onChange={e => setDay(e.target.value)}
            className="h-9 px-2 rounded-lg border border-border bg-input text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">不限</option>
            {DAYS.map(d => <option key={d}>{d}</option>)}
          </select>
        </div>
        {(brand || day) && (
          <div className="flex items-end">
            <button
              onClick={() => { setBrand(''); setDay('') }}
              className="h-9 px-3 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              清除筛选
            </button>
          </div>
        )}
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="bg-card rounded-2xl border border-border p-16 text-center">
          <p className="text-muted-foreground font-medium">没有找到符合条件的家充</p>
          <p className="text-sm text-muted-foreground mt-1">请尝试调整筛选条件</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {filtered.map(charger => (
            <RentChargerCard key={charger.id} charger={charger} />
          ))}
        </div>
      )}
    </div>
  )
}

function RentChargerCard({ charger }: { charger: Charger & { owner: Profile } }) {
  const totalRate = (charger.electricity_price + charger.service_fee).toFixed(3)

  return (
    <div className="bg-card rounded-2xl border border-border p-5 flex flex-col gap-4 hover:border-primary/30 hover:shadow-sm transition-all">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-base font-bold text-foreground">{charger.brand}</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground font-medium">{charger.power_kw} kW</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{charger.connector_type}</span>
          </div>
          <p className="text-sm text-muted-foreground">{charger.location_desc}</p>
          {charger.parking_number && (
            <p className="text-xs text-muted-foreground">车位：{charger.parking_number}</p>
          )}
        </div>
        <div className="text-right shrink-0">
          <p className="text-lg font-bold text-primary">{totalRate}</p>
          <p className="text-xs text-muted-foreground">元/度</p>
        </div>
      </div>

      {/* Available slots */}
      {charger.available_slots?.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {charger.available_slots.map((slot, i) => (
            <span key={i} className="text-xs px-2 py-1 rounded-lg bg-muted text-muted-foreground">
              {slot.day} {slot.start}–{slot.end}
            </span>
          ))}
        </div>
      )}

      {/* Owner & action */}
      <div className="flex items-center justify-between pt-1 border-t border-border">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center text-xs font-bold text-primary">
            {charger.owner?.name?.[0] ?? '?'}
          </div>
          <span className="text-sm text-muted-foreground">{charger.owner?.name ?? '车主'}</span>
        </div>
        <Link
          href={`/rent/${charger.id}`}
          className="h-9 px-5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity flex items-center"
        >
          查看详情
        </Link>
      </div>
    </div>
  )
}

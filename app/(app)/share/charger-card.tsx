'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import type { Charger } from '@/lib/types'
import { useRouter } from 'next/navigation'

interface ChargerCardProps {
  charger: Charger
}

export default function ChargerCard({ charger }: ChargerCardProps) {
  const [isShared, setIsShared] = useState(charger.is_shared)
  const [toggling, setToggling] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  async function handleToggle() {
    setToggling(true)
    const { error } = await supabase
      .from('chargers')
      .update({ is_shared: !isShared })
      .eq('id', charger.id)
    if (!error) {
      setIsShared(prev => !prev)
      router.refresh()
    }
    setToggling(false)
  }

  const totalRate = (charger.electricity_price + charger.service_fee).toFixed(3)

  return (
    <div className="bg-card rounded-2xl border border-border p-5 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="text-base font-bold text-foreground">{charger.brand}</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{charger.power_kw} kW</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{charger.connector_type}</span>
          </div>
          <p className="text-sm text-muted-foreground">{charger.location_desc}</p>
          {charger.parking_number && (
            <p className="text-xs text-muted-foreground">车位：{charger.parking_number}</p>
          )}
        </div>

        {/* Toggle */}
        <div className="flex flex-col items-end gap-2 shrink-0">
          <button
            onClick={handleToggle}
            disabled={toggling}
            className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 ${
              isShared ? 'bg-accent' : 'bg-muted'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                isShared ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
          <span className={`text-xs font-medium ${isShared ? 'text-accent' : 'text-muted-foreground'}`}>
            {isShared ? '共享中' : '已关闭'}
          </span>
        </div>
      </div>

      {/* Fee info */}
      <div className="flex items-center gap-4 text-sm">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs text-muted-foreground">电费</span>
          <span className="font-semibold text-foreground">{charger.electricity_price} 元/度</span>
        </div>
        <div className="w-px h-8 bg-border" />
        <div className="flex flex-col gap-0.5">
          <span className="text-xs text-muted-foreground">服务费</span>
          <span className="font-semibold text-foreground">{charger.service_fee} 元/度</span>
        </div>
        <div className="w-px h-8 bg-border" />
        <div className="flex flex-col gap-0.5">
          <span className="text-xs text-muted-foreground">综合价格</span>
          <span className="font-semibold text-primary">{totalRate} 元/度</span>
        </div>
      </div>

      {/* Available slots preview */}
      {charger.available_slots && charger.available_slots.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {charger.available_slots.slice(0, 4).map((slot, i) => (
            <span key={i} className="text-xs px-2 py-1 rounded-lg bg-secondary text-secondary-foreground">
              {slot.day} {slot.start}–{slot.end}
            </span>
          ))}
          {charger.available_slots.length > 4 && (
            <span className="text-xs px-2 py-1 rounded-lg bg-muted text-muted-foreground">
              +{charger.available_slots.length - 4} 个时段
            </span>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 pt-1 border-t border-border">
        <Link
          href={`/share/${charger.id}/edit`}
          className="flex-1 h-9 rounded-xl border border-border text-sm font-medium text-foreground hover:bg-muted transition-colors flex items-center justify-center gap-1.5"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
          </svg>
          编辑
        </Link>
        <Link
          href={`/requests?charger=${charger.id}`}
          className="flex-1 h-9 rounded-xl border border-border text-sm font-medium text-foreground hover:bg-muted transition-colors flex items-center justify-center gap-1.5"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
          </svg>
          查看申请
        </Link>
      </div>
    </div>
  )
}

import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import type { Charger, Profile } from '@/lib/types'
import RentalRequestForm from './rental-request-form'
import Link from 'next/link'

export default async function ChargerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  const { data: charger } = await supabase
    .from('chargers')
    .select('*, owner:profiles(id, name, phone)')
    .eq('id', id)
    .eq('is_shared', true)
    .single()

  if (!charger) notFound()

  const c = charger as Charger & { owner: Profile }
  const totalRate = (c.electricity_price + c.service_fee).toFixed(3)
  const isOwner = user?.id === c.owner_id

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-5">
      {/* Back */}
      <Link href="/rent" className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors w-fit">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="15 18 9 12 15 6" />
        </svg>
        返回列表
      </Link>

      {/* Info card */}
      <div className="bg-card rounded-2xl border border-border p-6 flex flex-col gap-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-foreground">{c.brand}</h1>
              <span className="text-sm px-2.5 py-0.5 rounded-full bg-secondary text-secondary-foreground font-medium">{c.power_kw} kW</span>
              <span className="text-sm px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground">{c.connector_type}</span>
            </div>
            <p className="text-sm text-muted-foreground">{c.location_desc}</p>
            {c.parking_number && (
              <p className="text-xs text-muted-foreground">车位号：{c.parking_number}</p>
            )}
          </div>
          <div className="text-right shrink-0">
            <p className="text-2xl font-bold text-primary">{totalRate}</p>
            <p className="text-xs text-muted-foreground">元/度</p>
          </div>
        </div>

        {/* Fee breakdown */}
        <div className="grid grid-cols-3 gap-3 bg-muted/50 rounded-xl p-4">
          <div className="text-center">
            <p className="text-xs text-muted-foreground mb-1">电费</p>
            <p className="font-semibold text-foreground">{c.electricity_price} 元/度</p>
          </div>
          <div className="text-center border-x border-border">
            <p className="text-xs text-muted-foreground mb-1">服务费</p>
            <p className="font-semibold text-foreground">{c.service_fee} 元/度</p>
          </div>
          <div className="text-center">
            <p className="text-xs text-muted-foreground mb-1">合计</p>
            <p className="font-semibold text-primary">{totalRate} 元/度</p>
          </div>
        </div>

        {/* Available slots */}
        {c.available_slots?.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-foreground">可预约时段</p>
            <div className="flex flex-wrap gap-2">
              {c.available_slots.map((slot, i) => (
                <span key={i} className="text-sm px-3 py-1.5 rounded-xl bg-secondary text-secondary-foreground">
                  {slot.day}  {slot.start} – {slot.end}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Description */}
        {c.description && (
          <div className="flex flex-col gap-1.5">
            <p className="text-sm font-medium text-foreground">备注说明</p>
            <p className="text-sm text-muted-foreground leading-relaxed">{c.description}</p>
          </div>
        )}

        {/* Owner info */}
        <div className="flex items-center gap-3 pt-4 border-t border-border">
          <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center text-base font-bold text-primary shrink-0">
            {c.owner?.name?.[0] ?? '?'}
          </div>
          <div>
            <p className="font-semibold text-foreground text-sm">{c.owner?.name ?? '车主'}</p>
            <p className="text-xs text-muted-foreground">家充车主</p>
          </div>
        </div>
      </div>

      {/* Request form */}
      {isOwner ? (
        <div className="bg-secondary rounded-2xl p-5 text-center text-sm text-muted-foreground">
          这是您自己发布的家充，无法向自己申请租用。
        </div>
      ) : user ? (
        <RentalRequestForm charger={c} userId={user.id} ownerId={c.owner_id} />
      ) : (
        <div className="bg-card rounded-2xl border border-border p-6 text-center">
          <p className="text-foreground font-semibold mb-3">登录后发起租用申请</p>
          <Link href="/auth/login" className="inline-flex h-10 px-6 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity items-center">
            立即登录
          </Link>
        </div>
      )}
    </div>
  )
}

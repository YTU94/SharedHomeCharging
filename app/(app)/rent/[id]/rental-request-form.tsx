'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Charger } from '@/lib/types'

interface RentalRequestFormProps {
  charger: Charger
  userId: string
  ownerId: string
}

export default function RentalRequestForm({ charger, userId, ownerId }: RentalRequestFormProps) {
  const router = useRouter()
  const supabase = createClient()

  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const tomorrowStr = tomorrow.toISOString().slice(0, 16)

  const [startTime, setStartTime] = useState(tomorrowStr)
  const [endTime, setEndTime] = useState('')
  const [message, setMessage] = useState('')
  const [estimatedKwh, setEstimatedKwh] = useState<number>(20)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const totalRate = charger.electricity_price + charger.service_fee
  const estimatedCost = (estimatedKwh * totalRate).toFixed(2)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (!endTime || new Date(endTime) <= new Date(startTime)) {
      setError('结束时间必须晚于开始时间')
      return
    }

    setSubmitting(true)
    const { data: request, error: reqErr } = await supabase
      .from('rental_requests')
      .insert({
        charger_id: charger.id,
        renter_id: userId,
        owner_id: ownerId,
        start_time: startTime,
        end_time: endTime,
        estimated_kwh: estimatedKwh,
        estimated_cost: Number(estimatedCost),
        message,
        status: 'pending',
      })
      .select()
      .single()

    if (reqErr) {
      setError(reqErr.message)
      setSubmitting(false)
      return
    }

    // Notify owner
    await supabase.from('notifications').insert({
      user_id: ownerId,
      request_id: request.id,
      type: 'new_request',
      title: '收到新的租用申请',
      body: `有用户申请使用您的 ${charger.brand} 充电桩（${new Date(startTime).toLocaleDateString('zh-CN')}）`,
    })

    router.push('/requests?tab=sent')
    router.refresh()
  }

  return (
    <div className="bg-card rounded-2xl border border-border p-6 flex flex-col gap-5">
      <h2 className="font-bold text-foreground text-lg">发起租用申请</h2>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">开始时间 <span className="text-destructive">*</span></label>
            <input
              type="datetime-local"
              required
              value={startTime}
              onChange={e => setStartTime(e.target.value)}
              className="h-11 px-3 rounded-xl border border-border bg-input text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">结束时间 <span className="text-destructive">*</span></label>
            <input
              type="datetime-local"
              required
              value={endTime}
              min={startTime}
              onChange={e => setEndTime(e.target.value)}
              className="h-11 px-3 rounded-xl border border-border bg-input text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-foreground">预计充电量 (度)</label>
          <input
            type="number"
            min={1}
            max={200}
            value={estimatedKwh}
            onChange={e => setEstimatedKwh(Number(e.target.value))}
            className="h-11 px-3 rounded-xl border border-border bg-input text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        {/* Cost estimate */}
        <div className="bg-secondary rounded-xl p-4 flex flex-col gap-2">
          <p className="text-xs font-medium text-muted-foreground">费用预估</p>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">电费 ({charger.electricity_price} 元/度 × {estimatedKwh} 度)</span>
            <span className="font-medium text-foreground">{(charger.electricity_price * estimatedKwh).toFixed(2)} 元</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">服务费 ({charger.service_fee} 元/度 × {estimatedKwh} 度)</span>
            <span className="font-medium text-foreground">{(charger.service_fee * estimatedKwh).toFixed(2)} 元</span>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-border">
            <span className="font-semibold text-foreground text-sm">预计总费用</span>
            <span className="font-bold text-primary text-lg">{estimatedCost} 元</span>
          </div>
          <p className="text-xs text-muted-foreground">以实际充电量结算，预估仅供参考</p>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-foreground">留言给车主</label>
          <textarea
            value={message}
            onChange={e => setMessage(e.target.value)}
            placeholder="可以说明您的车型、充电习惯等..."
            rows={3}
            className="px-3 py-2.5 rounded-xl border border-border bg-input text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
          />
        </div>

        {error && (
          <p className="text-sm text-destructive bg-destructive/10 px-3 py-2 rounded-lg">{error}</p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="h-11 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {submitting ? '提交中...' : '提交申请'}
        </button>
      </form>
    </div>
  )
}

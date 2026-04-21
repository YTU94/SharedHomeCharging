'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { RentalRequest, Profile, Charger, RequestStatus } from '@/lib/types'

const STATUS_LABELS: Record<RequestStatus, string> = {
  pending: '待审核',
  accepted: '已接受',
  rejected: '已拒绝',
  cancelled: '已取消',
  completed: '已完成',
}

const STATUS_COLORS: Record<RequestStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  accepted: 'bg-accent/15 text-accent',
  rejected: 'bg-destructive/15 text-destructive',
  cancelled: 'bg-muted text-muted-foreground',
  completed: 'bg-secondary text-secondary-foreground',
}

interface RequestsClientProps {
  sentRequests: (RentalRequest & { charger: Charger; owner: Profile })[]
  receivedRequests: (RentalRequest & { charger: Charger; renter: Profile })[]
  userId: string
  initialTab: 'sent' | 'received'
}

export default function RequestsClient({
  sentRequests,
  receivedRequests,
  userId,
  initialTab,
}: RequestsClientProps) {
  const [tab, setTab] = useState<'sent' | 'received'>(initialTab)

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">我的申请</h1>
        <p className="text-sm text-muted-foreground mt-1">管理租用申请及收到的请求</p>
      </div>

      {/* Tabs */}
      <div className="flex bg-muted rounded-xl p-1 gap-1 w-fit">
        <button
          onClick={() => setTab('sent')}
          className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === 'sent'
              ? 'bg-card text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          我发出的
          {sentRequests.length > 0 && (
            <span className="ml-1.5 text-xs text-muted-foreground">({sentRequests.length})</span>
          )}
        </button>
        <button
          onClick={() => setTab('received')}
          className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === 'received'
              ? 'bg-card text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          我收到的
          {receivedRequests.filter(r => r.status === 'pending').length > 0 && (
            <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold">
              {receivedRequests.filter(r => r.status === 'pending').length}
            </span>
          )}
        </button>
      </div>

      {/* Content */}
      {tab === 'sent' && (
        <div className="flex flex-col gap-4">
          {sentRequests.length === 0 ? (
            <EmptyState message="还没有发出的申请" sub="去租用页面找到合适的家充发起申请" />
          ) : (
            sentRequests.map(req => (
              <SentRequestCard key={req.id} request={req} userId={userId} />
            ))
          )}
        </div>
      )}

      {tab === 'received' && (
        <div className="flex flex-col gap-4">
          {receivedRequests.length === 0 ? (
            <EmptyState message="还没有收到申请" sub="开启家充共享后，租用方就可以向您申请" />
          ) : (
            receivedRequests.map(req => (
              <ReceivedRequestCard key={req.id} request={req} />
            ))
          )}
        </div>
      )}
    </div>
  )
}

function EmptyState({ message, sub }: { message: string; sub: string }) {
  return (
    <div className="bg-card rounded-2xl border border-border p-16 text-center">
      <p className="font-semibold text-foreground">{message}</p>
      <p className="text-sm text-muted-foreground mt-1">{sub}</p>
    </div>
  )
}

function SentRequestCard({
  request,
  userId,
}: {
  request: RentalRequest & { charger: Charger; owner: Profile }
  userId: string
}) {
  const [cancelling, setCancelling] = useState(false)
  const [localStatus, setLocalStatus] = useState<RequestStatus>(request.status)
  const router = useRouter()
  const supabase = createClient()

  async function handleCancel() {
    setCancelling(true)
    await supabase.from('rental_requests').update({ status: 'cancelled' }).eq('id', request.id)
    setLocalStatus('cancelled')
    setCancelling(false)
    router.refresh()
  }

  const start = new Date(request.start_time).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  const end = new Date(request.end_time).toLocaleString('zh-CN', { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="bg-card rounded-2xl border border-border p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="font-bold text-foreground">{request.charger?.brand} {request.charger?.power_kw} kW</span>
          <span className="text-sm text-muted-foreground">{request.charger?.location_desc}</span>
          <span className="text-xs text-muted-foreground">{start} ~ {end}</span>
        </div>
        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${STATUS_COLORS[localStatus]}`}>
          {STATUS_LABELS[localStatus]}
        </span>
      </div>

      {request.estimated_cost && (
        <div className="text-sm text-muted-foreground">
          预计费用：<span className="font-semibold text-foreground">{request.estimated_cost} 元</span>
          <span className="text-xs ml-1">（{request.estimated_kwh} 度）</span>
        </div>
      )}

      {request.message && (
        <div className="bg-muted rounded-xl px-4 py-3 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">我的留言：</span>{request.message}
        </div>
      )}

      {/* After accepted: show owner contact */}
      {localStatus === 'accepted' && (
        <div className="bg-accent/10 rounded-xl px-4 py-3 flex flex-col gap-2">
          <p className="text-sm font-semibold text-accent">申请已通过 — 联系车主</p>
          <p className="text-sm text-foreground">{request.owner?.name}</p>
          <p className="text-sm font-mono text-foreground">{request.owner?.phone}</p>
          {request.reply && (
            <p className="text-sm text-muted-foreground mt-1">
              <span className="font-medium text-foreground">车主回复：</span>{request.reply}
            </p>
          )}
        </div>
      )}

      {localStatus === 'rejected' && request.reply && (
        <div className="bg-destructive/10 rounded-xl px-4 py-3 text-sm">
          <span className="font-medium text-destructive">拒绝原因：</span>{request.reply}
        </div>
      )}

      {localStatus === 'pending' && (
        <button
          onClick={handleCancel}
          disabled={cancelling}
          className="h-9 rounded-xl border border-border text-sm text-muted-foreground hover:text-destructive hover:border-destructive/30 transition-colors disabled:opacity-50"
        >
          {cancelling ? '取消中...' : '撤销申请'}
        </button>
      )}
    </div>
  )
}

function ReceivedRequestCard({
  request,
}: {
  request: RentalRequest & { charger: Charger; renter: Profile }
}) {
  const [localStatus, setLocalStatus] = useState<RequestStatus>(request.status)
  const [reply, setReply] = useState(request.reply || '')
  const [acting, setActing] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  async function handleAction(newStatus: 'accepted' | 'rejected') {
    setActing(true)
    await supabase
      .from('rental_requests')
      .update({ status: newStatus, reply })
      .eq('id', request.id)

    // Notify renter
    await supabase.from('notifications').insert({
      user_id: request.renter_id,
      request_id: request.id,
      type: newStatus === 'accepted' ? 'request_accepted' : 'request_rejected',
      title: newStatus === 'accepted' ? '租用申请已通过' : '租用申请被拒绝',
      body: newStatus === 'accepted'
        ? `您对 ${request.charger?.brand} 充电桩的申请已通过，请联系车主。`
        : `您的申请未被接受${reply ? '：' + reply : ''}`,
    })

    setLocalStatus(newStatus)
    setActing(false)
    router.refresh()
  }

  const start = new Date(request.start_time).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  const end = new Date(request.end_time).toLocaleString('zh-CN', { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="bg-card rounded-2xl border border-border p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center text-xs font-bold text-primary shrink-0">
              {request.renter?.name?.[0] ?? '?'}
            </div>
            <span className="font-bold text-foreground">{request.renter?.name ?? '用户'}</span>
          </div>
          <span className="text-sm text-muted-foreground">充电桩：{request.charger?.brand} {request.charger?.power_kw} kW</span>
          <span className="text-xs text-muted-foreground">{start} ~ {end}</span>
        </div>
        <span className={`text-xs px-2.5 py-1 rounded-full font-medium shrink-0 ${STATUS_COLORS[localStatus]}`}>
          {STATUS_LABELS[localStatus]}
        </span>
      </div>

      {request.estimated_cost && (
        <div className="text-sm text-muted-foreground">
          预计费用：<span className="font-semibold text-foreground">{request.estimated_cost} 元</span>
          <span className="text-xs ml-1">（{request.estimated_kwh} 度）</span>
        </div>
      )}

      {request.message && (
        <div className="bg-muted rounded-xl px-4 py-3 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">申请留言：</span>{request.message}
        </div>
      )}

      {/* After accepted: show renter contact */}
      {localStatus === 'accepted' && (
        <div className="bg-accent/10 rounded-xl px-4 py-3 flex flex-col gap-1">
          <p className="text-sm font-semibold text-accent">已接受 — 租用方联系方式</p>
          <p className="text-sm text-foreground">{request.renter?.name}</p>
          <p className="text-sm font-mono text-foreground">{request.renter?.phone}</p>
        </div>
      )}

      {localStatus === 'pending' && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">回复（可选）</label>
            <textarea
              value={reply}
              onChange={e => setReply(e.target.value)}
              rows={2}
              placeholder="可以补充说明停车方式、注意事项等..."
              className="px-3 py-2 rounded-xl border border-border bg-input text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => handleAction('rejected')}
              disabled={acting}
              className="flex-1 h-10 rounded-xl border border-destructive/30 text-destructive text-sm font-medium hover:bg-destructive/10 transition-colors disabled:opacity-50"
            >
              拒绝
            </button>
            <button
              onClick={() => handleAction('accepted')}
              disabled={acting}
              className="flex-1 h-10 rounded-xl bg-accent text-accent-foreground text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {acting ? '处理中...' : '接受'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import type { Charger } from '@/lib/types'
import ChargerCard from './charger-card'
import Link from 'next/link'

export default async function SharePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: chargers } = await supabase
    .from('chargers')
    .select('*')
    .eq('owner_id', user.id)
    .order('created_at', { ascending: false })

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">我的共享家充</h1>
          <p className="text-sm text-muted-foreground mt-1">管理您发布的充电桩</p>
        </div>
        <Link
          href="/share/new"
          className="h-10 px-5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity flex items-center gap-2"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          发布家充
        </Link>
      </div>

      {!chargers || chargers.length === 0 ? (
        <div className="bg-card rounded-2xl border border-border p-16 text-center">
          <div className="w-16 h-16 rounded-2xl bg-muted mx-auto mb-4 flex items-center justify-center">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="oklch(0.52 0.02 240)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="1" y="6" width="22" height="13" rx="2" /><path d="M12 11v4" /><path d="M10 13h4" />
            </svg>
          </div>
          <p className="text-foreground font-semibold mb-2">还没有发布家充</p>
          <p className="text-sm text-muted-foreground mb-6">发布您的家用充电桩，开始接受租用并获得收益</p>
          <Link
            href="/share/new"
            className="inline-flex items-center h-10 px-6 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            立即发布
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {(chargers as Charger[]).map(charger => (
            <ChargerCard key={charger.id} charger={charger} />
          ))}
        </div>
      )}
    </div>
  )
}

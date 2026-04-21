import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import type { Notification } from '@/lib/types'
import NotificationsClient from './notifications-client'

export default async function NotificationsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: notifications } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(50)

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">通知中心</h1>
        <p className="text-sm text-muted-foreground mt-1">申请相关的所有通知</p>
      </div>
      <NotificationsClient notifications={(notifications ?? []) as Notification[]} userId={user.id} />
    </div>
  )
}

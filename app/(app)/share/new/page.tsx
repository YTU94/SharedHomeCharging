import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import ChargerForm from '../charger-form'

export default async function NewChargerPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">发布家充</h1>
        <p className="text-sm text-muted-foreground mt-1">填写充电桩信息后开始接受租用申请</p>
      </div>
      <ChargerForm userId={user.id} />
    </div>
  )
}

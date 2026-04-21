import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import ChargerForm from '../../charger-form'
import type { Charger } from '@/lib/types'

export default async function EditChargerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: charger } = await supabase
    .from('chargers')
    .select('*')
    .eq('id', id)
    .eq('owner_id', user.id)
    .single()

  if (!charger) notFound()

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">编辑家充</h1>
        <p className="text-sm text-muted-foreground mt-1">修改充电桩信息</p>
      </div>
      <ChargerForm charger={charger as Charger} userId={user.id} />
    </div>
  )
}

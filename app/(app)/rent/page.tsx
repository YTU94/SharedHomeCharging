import { createClient } from '@/lib/supabase/server'
import type { Charger, Profile } from '@/lib/types'
import ChargerListClient from './charger-list-client'

export default async function RentPage({
  searchParams,
}: {
  searchParams: Promise<{ brand?: string; day?: string }>
}) {
  const { brand, day } = await searchParams
  const supabase = await createClient()

  let query = supabase
    .from('chargers')
    .select('*, owner:profiles(id, name, phone)')
    .eq('is_shared', true)
    .order('created_at', { ascending: false })

  if (brand) {
    query = query.eq('brand', brand)
  }

  const { data: chargers } = await query

  // Client-side filter by day since available_slots is JSONB
  let filtered = (chargers ?? []) as (Charger & { owner: Profile })[]
  if (day) {
    filtered = filtered.filter(c =>
      c.available_slots?.some(s => s.day === day || s.day === '每天')
    )
  }

  const allBrands = Array.from(new Set((chargers ?? []).map((c: Charger) => c.brand))).sort()

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">租用家充</h1>
        <p className="text-sm text-muted-foreground mt-1">
          找到 <span className="font-semibold text-foreground">{filtered.length}</span> 个可用家充
        </p>
      </div>
      <ChargerListClient chargers={filtered} allBrands={allBrands} initialBrand={brand} initialDay={day} />
    </div>
  )
}

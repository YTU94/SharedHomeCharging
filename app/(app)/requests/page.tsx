import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import type { RentalRequest, Profile, Charger } from '@/lib/types'
import RequestsClient from './requests-client'

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; charger?: string }>
}) {
  const { tab, charger: chargerId } = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  // Requests I sent (as renter)
  const { data: sentRaw } = await supabase
    .from('rental_requests')
    .select(`
      *,
      charger:chargers(*),
      owner:profiles!owner_id(id, name, phone)
    `)
    .eq('renter_id', user.id)
    .order('created_at', { ascending: false })

  // Requests I received (as owner)
  let receivedQuery = supabase
    .from('rental_requests')
    .select(`
      *,
      charger:chargers(*),
      renter:profiles!renter_id(id, name, phone)
    `)
    .eq('owner_id', user.id)
    .order('created_at', { ascending: false })

  if (chargerId) {
    receivedQuery = receivedQuery.eq('charger_id', chargerId)
  }

  const { data: receivedRaw } = await receivedQuery

  return (
    <RequestsClient
      sentRequests={(sentRaw ?? []) as (RentalRequest & { charger: Charger; owner: Profile })[]}
      receivedRequests={(receivedRaw ?? []) as (RentalRequest & { charger: Charger; renter: Profile })[]}
      userId={user.id}
      initialTab={tab === 'received' ? 'received' : 'sent'}
    />
  )
}

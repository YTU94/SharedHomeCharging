export interface Profile {
  id: string
  name: string
  phone: string
  avatar_url: string | null
  created_at: string
}

export interface AvailableSlot {
  day: string
  start: string
  end: string
}

export interface Charger {
  id: string
  owner_id: string
  location_desc: string
  parking_number: string
  brand: string
  power_kw: number
  connector_type: string
  electricity_price: number
  service_fee: number
  available_slots: AvailableSlot[]
  images: string[]
  is_shared: boolean
  description: string
  created_at: string
  updated_at: string
  owner?: Profile
}

export type RequestStatus =
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'cancelled'
  | 'completed'

export interface RentalRequest {
  id: string
  charger_id: string
  renter_id: string
  owner_id: string
  start_time: string
  end_time: string
  estimated_kwh: number | null
  estimated_cost: number | null
  actual_kwh: number | null
  actual_cost: number | null
  status: RequestStatus
  message: string
  reply: string
  created_at: string
  updated_at: string
  charger?: Charger
  renter?: Profile
  owner?: Profile
}

export interface Notification {
  id: string
  user_id: string
  request_id: string | null
  type: string
  title: string
  body: string
  is_read: boolean
  created_at: string
}

export interface AuthSession {
  access_token: string
  refresh_token: string
  expires_at: number
  user: {
    id: string
    email: string
    user_metadata?: { name?: string; phone?: string }
  }
}

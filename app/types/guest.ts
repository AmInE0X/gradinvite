export interface Guest {
  id: string
  first_name: string
  last_name: string
  phone: string | null
  email: string | null
  invitation_status: 'pending' | 'sent' | 'viewed'
  rsvp_status: 'pending' | 'confirmed' | 'declined'
  attendance_count: number
  max_attendees: number
  rsvp_note: string | null
  invitation_image_path: string | null
  responded_at: string | null
  created_at: string
}

export interface GuestListResponse {
  items: Guest[]
  total: number
  page: number
  pageSize: number
}

export interface AdminStats {
  totals: {
    guests: number
    confirmed: number
    declined: number
    pending: number
    viewed: number
    sent: number
    attendees: number
  }
  responseRate: number | null
  activity: Array<{
    date: string
    viewed: number
    confirmed: number
    declined: number
  }>
}

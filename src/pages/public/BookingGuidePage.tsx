import { useEffect } from 'react'
import { ClientBookingGuide } from '@/features/discovery'

export function BookingGuidePage() {
  useEffect(() => {
    const previousTitle = document.title
    document.title = 'Hướng dẫn đặt phòng — StayHub'
    return () => {
      document.title = previousTitle
    }
  }, [])

  return <ClientBookingGuide />
}

import { useHotelWorkspace } from '@/features/hotels'
import { BookingList } from '@/features/bookings'
import { PageHeader } from '@/shared/ui/PageHeader'

export function HotelBookingsPage() {
  const { hotel, hotelId } = useHotelWorkspace()
  if (!hotel) return null
  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      <PageHeader
        kicker="VẬN HÀNH ĐẶT PHÒNG"
        title="Danh sách đặt phòng"
        description={`Theo dõi và xử lý đơn đặt phòng tại ${hotel.name}.`}
      />
      <BookingList hotelId={hotelId} />
    </div>
  )
}

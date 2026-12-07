import { useHotelWorkspace, useHotelProfileAccess, HotelProfileReadOnly, HotelPoliciesForm } from '@/features/hotels'
import { PageHeader } from '@/shared/ui/PageHeader'

export function HotelPoliciesPage() {
  const { hotel, hotelId } = useHotelWorkspace()
  const { canEditProfile, readOnlyReason } = useHotelProfileAccess(hotel)
  if (!hotel) return null
  return (
    <div className="hotel-policies-page max-w-4xl space-y-6">
      <PageHeader
        breadcrumbItems={[
          { label: 'Khách sạn', to: '/hotels' },
          { label: hotel.name, to: `/hotels/${hotelId}` },
          { label: 'Chính sách' },
        ]}
        title="Chính sách & Quy định"
        description="Thiết lập khung giờ nhận/trả phòng tiêu chuẩn và chính sách hủy phòng áp dụng cho các đơn đặt mới."
      />
      {canEditProfile ? <HotelPoliciesForm hotel={hotel} /> : <HotelProfileReadOnly hotel={hotel} reason={readOnlyReason} />}
    </div>
  )
}

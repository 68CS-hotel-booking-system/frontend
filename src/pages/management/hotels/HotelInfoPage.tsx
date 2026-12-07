import { useHotelWorkspace, useHotelProfileAccess, HotelProfileReadOnly, HotelGeneralEditForm, useCitiesQuery } from '@/features/hotels'
import { PageHeader } from '@/shared/ui/PageHeader'
import { PageLoading } from '@/shared/ui/PageLoading'

export function HotelInfoPage() {
  const { hotel } = useHotelWorkspace()
  const { canEditProfile, readOnlyReason } = useHotelProfileAccess(hotel)
  const citiesQuery = useCitiesQuery()

  if (!hotel) return null

  if (citiesQuery.isPending) {
    return <PageLoading />
  }

  const cities = citiesQuery.data ?? []

  return (
    <div className="hotel-info-page max-w-6xl mx-auto space-y-5">
      <PageHeader
        kicker="HỒ SƠ KHÁCH SẠN"
        title="Thông tin chung"
        description="Cập nhật tên cơ sở, liên hệ, vị trí địa lý và khung giờ nhận trả phòng."
      />

      {canEditProfile ? <HotelGeneralEditForm hotel={hotel} cities={cities} /> : <HotelProfileReadOnly hotel={hotel} reason={readOnlyReason} />}
    </div>
  )
}

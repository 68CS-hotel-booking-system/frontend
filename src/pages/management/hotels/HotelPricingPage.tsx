import { useSearchParams } from 'react-router'
import { useHotelWorkspace, RoomTypeDailyRatesPanel } from '@/features/hotels'
import { PageHeader } from '@/shared/ui/PageHeader'
import { RoomInventoryPanel, useManagementRoomTypesQuery } from '@/features/rooms'
import { ErrorState } from '@/shared/ui/ErrorState'
import { PageLoading } from '@/shared/ui/PageLoading'

export function HotelPricingPage() {
  const { hotel, hotelId } = useHotelWorkspace()
  const roomTypesQuery = useManagementRoomTypesQuery(hotelId)
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') === 'inventory' ? 'inventory' : 'rates'

  const switchTab = (tab: 'rates' | 'inventory') => {
    setSearchParams(tab === 'inventory' ? { tab: 'inventory' } : {}, { replace: true })
  }

  if (!hotel) return null
  if (roomTypesQuery.isPending) return <PageLoading />
  if (roomTypesQuery.isError) return <ErrorState error={roomTypesQuery.error} onRetry={() => void roomTypesQuery.refetch()} />

  const roomTypes = roomTypesQuery.data?.map((type) => ({
    ...type, hotelId, isActive: type.active,
  }))

  return (
    <div className="hotel-pricing-page max-w-6xl mx-auto space-y-5 pb-10">
      <PageHeader
        kicker="DOANH THU &amp; PHÂN PHỐI"
        title="Giá &amp; Tồn kho"
        description="Điều chỉnh giá phòng theo ngày lưu trú, theo dõi tồn kho và quản lý lịch chặn phòng."
      />

      <div className="border-b border-[#dce7e3]">
        <div
          role="tablist"
          aria-label="Khu vực Giá và Tồn kho"
          className="flex items-center gap-6"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'rates'}
            onClick={() => switchTab('rates')}
            className={`pb-2.5 text-sm border-0 border-b-2 bg-transparent cursor-pointer whitespace-nowrap ${
              activeTab === 'rates'
                ? 'border-[#0b5f53] text-[#0b5f53] font-semibold'
                : 'border-transparent text-[#556b66] hover:text-[#13221f] font-medium'
            }`}
          >
            Lịch giá theo ngày
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'inventory'}
            onClick={() => switchTab('inventory')}
            className={`pb-2.5 text-sm border-0 border-b-2 bg-transparent cursor-pointer whitespace-nowrap ${
              activeTab === 'inventory'
                ? 'border-[#0b5f53] text-[#0b5f53] font-semibold'
                : 'border-transparent text-[#556b66] hover:text-[#13221f] font-medium'
            }`}
          >
            Tồn kho &amp; Lịch phòng
          </button>
        </div>
      </div>

      {activeTab === 'rates' ? (
        <RoomTypeDailyRatesPanel
          key={`rates-${hotelId}`}
          hotelId={hotelId}
          roomTypes={roomTypes}
          hotelStatus={hotel.status}
        />
      ) : (
        <RoomInventoryPanel
          key={`inventory-${hotelId}`}
          hotelId={hotelId}
          hotelStatus={hotel.status}
        />
      )}
    </div>
  )
}

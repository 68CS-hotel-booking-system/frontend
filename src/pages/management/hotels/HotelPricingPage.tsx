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

      <div
        role="tablist"
        aria-label="Khu vực Giá và Tồn kho"
        className="flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'rates'}
          onClick={() => switchTab('rates')}
          style={{ color: activeTab === 'rates' ? '#ffffff' : '#354c47' }}
          className={`px-4 py-2 rounded-full text-xs cursor-pointer border ${
            activeTab === 'rates'
              ? 'bg-[#0b5f53] border-[#0b5f53] font-semibold'
              : 'bg-white border-[#dce7e3] font-medium hover:border-[#0b5f53]/50'
          }`}
        >
          Lịch giá theo ngày
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'inventory'}
          onClick={() => switchTab('inventory')}
          style={{ color: activeTab === 'inventory' ? '#ffffff' : '#354c47' }}
          className={`px-4 py-2 rounded-full text-xs cursor-pointer border ${
            activeTab === 'inventory'
              ? 'bg-[#0b5f53] border-[#0b5f53] font-semibold'
              : 'bg-white border-[#dce7e3] font-medium hover:border-[#0b5f53]/50'
          }`}
        >
          Tồn kho &amp; Lịch phòng
        </button>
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

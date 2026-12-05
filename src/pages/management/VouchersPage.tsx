import { useState } from 'react'
import { Link } from 'react-router'
import { Alert, Button, Pagination } from 'antd'
import { PlusOutlined, ReloadOutlined, ShopOutlined } from '@ant-design/icons'
import { useCurrentUser } from '@/features/auth'
import { HotelStatusBadge, useManagementHotelsQuery } from '@/features/hotels'
import { VoucherPanel } from '@/features/vouchers'
import { ErrorState } from '@/shared/ui/ErrorState'
import { PageLoading } from '@/shared/ui/PageLoading'

export function VouchersPage() {
  const { currentUser, isAdmin } = useCurrentUser()
  const [hotelPage, setHotelPage] = useState(0)
  const [chosen, setChosen] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const hotels = useManagementHotelsQuery({ page: hotelPage, size: 50 })

  if (isAdmin || !currentUser?.roles.includes('HOTEL_OWNER')) {
    return (
      <div className="voucher-page w-full max-w-6xl mx-auto">
        <Alert type="warning" showIcon title="Voucher chỉ dành cho chủ khách sạn." />
      </div>
    )
  }

  const hotelList = hotels.data?.content ?? []
  const selectedHotel = hotelList.find((h) => h.id === chosen) ?? hotelList[0]
  const selected = selectedHotel?.id

  return (
    <div className="voucher-page w-full max-w-6xl mx-auto flex flex-col gap-6">
      {/* Page Title Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-admin-border">
        <div className="min-w-0">
          <h1 className="voucher-page-title">Voucher &amp; Ưu đãi</h1>
          <p className="text-[14.5px] text-admin-muted mt-1.5 mb-0 max-w-[68ch] leading-relaxed">
            Tạo và quản lý mã giảm giá cho từng cơ sở lưu trú.
          </p>
        </div>

        {selected && (
          <Button
            type="primary"
            icon={<PlusOutlined aria-hidden="true" />}
            onClick={() => setCreateOpen(true)}
            className="console-primary-btn shrink-0 self-start sm:self-auto"
          >
            Tạo voucher mới
          </Button>
        )}
      </div>

      {hotels.isPending ? (
        <div className="console-card p-6">
          <PageLoading />
        </div>
      ) : hotels.isError ? (
        <div className="console-card p-6">
          <ErrorState error={hotels.error} onRetry={() => void hotels.refetch()} />
        </div>
      ) : hotelList.length === 0 ? (
        <section className="console-card p-8 text-center flex flex-col items-center gap-3">
          <span className="w-12 h-12 rounded-2xl bg-admin-teal-tint border border-admin-teal-border text-admin-teal flex items-center justify-center text-xl">
            <ShopOutlined aria-hidden="true" />
          </span>
          <h2 className="text-lg font-bold text-admin-ink m-0">Bạn chưa có khách sạn để tạo voucher</h2>
          <p className="text-sm text-admin-muted max-w-md m-0">
            Hãy tạo ít nhất một cơ sở lưu trú trước khi thiết lập chương trình ưu đãi cho khách đặt phòng.
          </p>
          <Link to="/hotels/new" className="console-primary-btn mt-1">
            <PlusOutlined aria-hidden="true" />
            <span>Tạo khách sạn đầu tiên</span>
          </Link>
        </section>
      ) : (
        <>
          {/* Hotel Switcher Card */}
          <section className="console-card p-4 sm:p-5 flex flex-col gap-3" aria-label="Chọn khách sạn áp dụng">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
              <div className="flex-1 min-w-0 max-w-lg flex flex-col gap-1.5">
                <label htmlFor="voucher-hotel" className="text-[13px] font-semibold text-admin-ink">
                  Cơ sở lưu trú đang quản lý
                </label>
                <select
                  id="voucher-hotel"
                  className="voucher-select"
                  value={selected}
                  onChange={(event) => {
                    setChosen(event.target.value)
                    setCreateOpen(false)
                  }}
                >
                  {hotelList.map((hotel) => (
                    <option key={hotel.id} value={hotel.id}>
                      {hotel.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {selectedHotel && <HotelStatusBadge status={selectedHotel.status} />}
                <Button
                  icon={<ReloadOutlined aria-hidden="true" />}
                  loading={hotels.isFetching}
                  onClick={() => void hotels.refetch()}
                  className="!min-h-[44px] !rounded-[10px]"
                >
                  Tải lại khách sạn
                </Button>
              </div>
            </div>

            {hotels.data && hotels.data.totalPages > 1 && (
              <div className="pt-2 border-t border-admin-border">
                <Pagination
                  current={hotelPage + 1}
                  total={hotels.data.totalElements}
                  pageSize={50}
                  showSizeChanger={false}
                  onChange={(pageNumber) => {
                    setChosen('')
                    setCreateOpen(false)
                    setHotelPage(pageNumber - 1)
                  }}
                />
              </div>
            )}
          </section>

          {selected && (
            <VoucherPanel
              key={selected}
              hotelId={selected}
              hotelName={selectedHotel?.name}
              createOpen={createOpen}
              onCreateOpenChange={setCreateOpen}
            />
          )}
        </>
      )}
    </div>
  )
}

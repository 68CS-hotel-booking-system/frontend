import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AppstoreOutlined,
  CheckOutlined,
  DownOutlined,
  PlusOutlined,
  SearchOutlined,
  ShopOutlined,
} from '@ant-design/icons'
import { Input, Popover } from 'antd'
import { useLocation, useNavigate } from 'react-router'
import { useHotelWorkspace } from '../context/hotel-workspace-context'
import { useHotelCoverImage } from '../hooks/use-hotel-cover-image'
import { useManagementHotelsQuery } from '../hooks/use-hotel-list-query'

interface SwitcherHotelItemProps {
  hotel: {
    id: string
    name: string
    cityName?: string
    address?: string
    coverImageUrl?: string | null
    status?: string
  }
  isSelected: boolean
  onSelect: () => void
}

function SwitcherHotelItem({ hotel, isSelected, onSelect }: SwitcherHotelItemProps) {
  const { data: coverUrl } = useHotelCoverImage(hotel.id, hotel.coverImageUrl)
  const displayImage = coverUrl || hotel.coverImageUrl
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const showImage = Boolean(displayImage) && failedUrl !== displayImage

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full min-h-[52px] flex items-center justify-between p-2 rounded-xl text-left transition-colors text-xs border cursor-pointer ${
        isSelected
          ? 'bg-[#eef8f5] text-[#0b5f53] font-semibold border-[#bcd8cf]'
          : 'bg-transparent text-[#12211d] hover:bg-[#f7fbfa] border-transparent'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-9 h-9 rounded-lg bg-[#eef3f1] border border-[#dce7e3] overflow-hidden flex items-center justify-center shrink-0">
          {showImage && displayImage ? (
            <img
              src={displayImage}
              alt=""
              className="w-full h-full object-cover"
              loading="lazy"
              onError={() => setFailedUrl(displayImage)}
            />
          ) : (
            <div
              className={`w-full h-full flex items-center justify-center ${
                isSelected ? 'bg-[#0b5f53] text-white' : 'bg-[#eef3f1] text-[#344a44]'
              }`}
              aria-hidden="true"
            >
              <ShopOutlined className="text-sm" />
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span
              className={`truncate text-xs ${
                isSelected ? 'font-bold text-[#08473e]' : 'font-semibold text-[#12211d]'
              }`}
            >
              {hotel.name}
            </span>
            {hotel.status === 'DRAFT' && (
              <span className="text-xs px-1.5 py-0.5 rounded bg-[#eef3f1] text-[#344a44] font-medium shrink-0">
                Nháp
              </span>
            )}
          </div>
          <div className="text-xs text-[#526760] truncate font-normal mt-0.5">
            {hotel.cityName || hotel.address || 'Cơ sở lưu trú'}
          </div>
        </div>
      </div>
      {isSelected && <CheckOutlined className="text-[#0b5f53] shrink-0 text-xs ml-2" aria-hidden="true" />}
    </button>
  )
}

export function HotelSwitcher() {
  const [open, setOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [failedTriggerUrl, setFailedTriggerUrl] = useState<string | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const navigate = useNavigate()
  const location = useLocation()
  const { hotel, hotelId, completion } = useHotelWorkspace()

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open])

  // Danh sách khách sạn của owner để switch
  const hotelsQuery = useManagementHotelsQuery({ page: 0, size: 50 })
  const allHotels = hotelsQuery.data?.content ?? []

  // Khách sạn hiện tại và các khách sạn khác
  const currentHotel = allHotels.find((h) => h.id === hotelId) || hotel
  const otherHotels = allHotels.filter((h) => h.id !== hotelId)

  // Ảnh bìa của khách sạn hiện tại trên nút Trigger
  const { data: currentCoverUrl } = useHotelCoverImage(
    hotelId,
    currentHotel?.coverImageUrl || hotel?.coverImageUrl,
  )
  const triggerCoverImage = currentCoverUrl || currentHotel?.coverImageUrl || hotel?.coverImageUrl
  const showTriggerImage = Boolean(triggerCoverImage) && failedTriggerUrl !== triggerCoverImage

  // Filter theo ô tìm kiếm
  const normalizedKeyword = searchTerm.trim().toLowerCase()
  const filteredOtherHotels = useMemo(() => {
    if (!normalizedKeyword) return otherHotels
    return otherHotels.filter(
      (h) =>
        h.name.toLowerCase().includes(normalizedKeyword) ||
        (h.cityName && h.cityName.toLowerCase().includes(normalizedKeyword)) ||
        (h.address && h.address.toLowerCase().includes(normalizedKeyword)),
    )
  }, [otherHotels, normalizedKeyword])

  const isCurrentMatching = useMemo(() => {
    if (!currentHotel) return false
    if (!normalizedKeyword) return true
    return (
      currentHotel.name.toLowerCase().includes(normalizedKeyword) ||
      (currentHotel.cityName && currentHotel.cityName.toLowerCase().includes(normalizedKeyword)) ||
      (currentHotel.address && currentHotel.address.toLowerCase().includes(normalizedKeyword))
    )
  }, [currentHotel, normalizedKeyword])

  // Trích xuất sub-path hiện tại: /hotels/:hotelId(/subpath...)
  const handleSelectHotel = (targetId: string) => {
    if (targetId === hotelId) {
      setOpen(false)
      return
    }

    const segments = location.pathname.split('/').filter(Boolean)
    const subPath = segments.slice(2).join('/')
    const nextUrl = subPath ? `/hotels/${targetId}/${subPath}` : `/hotels/${targetId}`

    setOpen(false)
    void navigate(nextUrl)
  }

  const hotelName = hotel?.name || currentHotel?.name || 'Đang tải...'

  const popoverContent = (
    <div className="w-[340px] max-w-[calc(100vw-32px)] flex flex-col p-1">
      {/* Header Popover: Tiêu đề + Số lượng */}
      <div className="px-2 pt-1 pb-2 flex items-center justify-between border-b border-[#dce7e3]">
        <span className="text-xs font-bold text-[#344a44] uppercase tracking-wider">
          Chuyển cơ sở lưu trú
        </span>
        <span className="text-xs font-semibold text-[#344a44] bg-[#eef3f1] px-2 py-0.5 rounded-full">
          {allHotels.length} cơ sở
        </span>
      </div>

      {/* Ô tìm kiếm nhanh nếu có từ 3 khách sạn trở lên */}
      {allHotels.length > 2 && (
        <div className="pt-2 px-1 pb-1">
          <Input
            placeholder="Tìm theo tên hoặc địa chỉ..."
            aria-label="Tìm cơ sở theo tên hoặc địa chỉ"
            prefix={<SearchOutlined className="text-[#526760] text-xs" aria-hidden="true" />}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            allowClear
            size="middle"
            className="!min-h-[44px] !rounded-xl !text-xs !bg-[#f7fbfa] hover:!bg-white focus:!bg-white !border-[#bfd3cd]"
          />
        </div>
      )}

      {/* Vùng danh sách cuộn độc lập */}
      <div className="max-h-[300px] overflow-y-auto px-1 py-1 space-y-1 scrollbar-thin">
        {/* Khách sạn hiện tại (Đang quản lý) */}
        {currentHotel && isCurrentMatching && (
          <div>
            <div className="text-xs font-bold text-[#526760] uppercase tracking-wider px-1 py-1">
              Đang quản lý
            </div>
            <SwitcherHotelItem
              hotel={{
                ...currentHotel,
                coverImageUrl: triggerCoverImage,
              }}
              isSelected={true}
              onSelect={() => setOpen(false)}
            />
          </div>
        )}

        {/* Các cơ sở khác */}
        {filteredOtherHotels.length > 0 && (
          <div className="pt-1">
            <div className="text-xs font-bold text-[#526760] uppercase tracking-wider px-1 py-1">
              Cơ sở khác ({filteredOtherHotels.length})
            </div>
            <div className="space-y-1">
              {filteredOtherHotels.map((item) => (
                <SwitcherHotelItem
                  key={item.id}
                  hotel={item}
                  isSelected={false}
                  onSelect={() => handleSelectHotel(item.id)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Khi tìm kiếm không có kết quả */}
        {!isCurrentMatching && filteredOtherHotels.length === 0 && (
          <div className="py-6 text-center text-xs text-[#526760]">
            Không tìm thấy cơ sở phù hợp với &ldquo;{searchTerm}&rdquo;
          </div>
        )}
      </div>

      {/* Footer hành động nhanh */}
      <div className="pt-2 mt-1 border-t border-[#dce7e3] px-1 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            setOpen(false)
            void navigate('/hotels')
          }}
          className="min-h-[44px] text-xs text-[#344a44] hover:text-[#0b5f53] font-medium flex items-center gap-1.5 px-3 rounded-lg hover:bg-[#f7fbfa] transition-colors border-0 bg-transparent cursor-pointer"
        >
          <AppstoreOutlined className="text-xs" aria-hidden="true" />
          <span>Xem tất cả ({allHotels.length})</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false)
            void navigate('/hotels?create=true')
          }}
          className="min-h-[44px] text-xs text-[#0b5f53] hover:text-[#08473e] font-semibold flex items-center gap-1 px-3 rounded-lg hover:bg-[#eef8f5] transition-colors border-0 bg-transparent cursor-pointer"
        >
          <PlusOutlined className="text-xs" aria-hidden="true" />
          <span>Thêm cơ sở</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="hotel-switcher-container min-w-0 flex-1 sm:flex-initial">
      <Popover
        content={popoverContent}
        trigger="click"
        open={open}
        onOpenChange={setOpen}
        placement="bottomLeft"
      >
        <button
          ref={triggerRef}
          type="button"
          className="inline-flex min-h-[44px] w-full sm:w-auto min-w-0 items-center gap-2.5 px-3 py-1.5 rounded-xl border border-[#dce7e3] bg-white hover:bg-[#f7fbfa] hover:border-[#bcd8cf] transition-colors cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b5f53] shadow-2xs"
          aria-label={`Khách sạn hiện tại: ${hotelName}. Bấm để đổi khách sạn.`}
          aria-expanded={open}
          aria-haspopup="dialog"
        >
          <div className="w-8 h-8 rounded-lg bg-[#eef8f5] text-[#0b5f53] border border-[#dce7e3] overflow-hidden flex items-center justify-center shrink-0">
            {showTriggerImage && triggerCoverImage ? (
              <img
                src={triggerCoverImage}
                alt=""
                className="w-full h-full object-cover"
                onError={() => setFailedTriggerUrl(triggerCoverImage)}
              />
            ) : (
              <ShopOutlined className="text-base" aria-hidden="true" />
            )}
          </div>
          <div className="flex flex-1 flex-col min-w-0">
            <span className="text-xs uppercase tracking-wide font-medium text-[#526760] leading-none">
              Cơ sở đang quản lý
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <strong className="text-xs sm:text-sm font-semibold text-[#12211d] line-clamp-2 sm:line-clamp-1 sm:max-w-[260px]">
                {hotelName}
              </strong>
            </div>
          </div>
          <span className="hidden sm:inline-flex text-xs font-semibold text-[#0b5f53] bg-[#eef8f5] px-2 py-0.5 rounded-full shrink-0">
            {Object.values(completion.resourceStates ?? {}).includes('loading') ? 'Đang tải hồ sơ…' : Object.values(completion.resourceStates ?? {}).includes('error') ? 'Chưa tải đủ hồ sơ' : `Hoàn thiện ${completion.percent}%`}
          </span>
          <DownOutlined
            aria-hidden="true"
            className={`hotel-switcher-chevron text-xs text-[#526760] shrink-0 transition-transform duration-200 ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>
      </Popover>
    </div>
  )
}

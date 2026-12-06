import { Button, Descriptions, Modal, Tag } from 'antd'
import { RoomTypeAmenitiesSummary } from '@/features/hotels'
import { formatCurrencyAmount } from '@/shared/lib/format'
import type { ManagementRoomType } from '../api/room-type-api'
import { RoomTypeImagesManager } from './RoomTypeImagesManager'

export function RoomTypeDetailsModal({ hotelId, roomType, onClose, onEdit, onAmenities, onViewRooms, readOnly = false }: {
  hotelId: string
  roomType: ManagementRoomType
  onClose: () => void
  onEdit: () => void
  onAmenities: () => void
  onViewRooms: () => void
  readOnly?: boolean
}) {
  const basePriceNode =
    roomType.basePrice === undefined ? (
      <span className="text-xs text-[#526760]">Chưa tải được giá</span>
    ) : roomType.basePrice > 0 ? (
      <span className="font-semibold text-[#12211d] tabular-nums">
        {formatCurrencyAmount(roomType.basePrice, 'VND')}
      </span>
    ) : (
      <Tag color="warning" className="!m-0 !rounded-full font-semibold">
        Chưa thiết lập
      </Tag>
    )

  return (
    <Modal
      className="hotel-rooms-modal"
      open
      centered
      destroyOnHidden
      title="Chi tiết hạng phòng"
      onCancel={onClose}
      width={720}
      footer={null}
    >
      <div className="hotel-rooms-modal-scroll space-y-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="rooms-modal-heading">{roomType.name}</h2>
          <Tag
            color={roomType.active ? 'success' : 'default'}
            className="!m-0 !rounded-full text-xs font-semibold"
          >
            {roomType.active ? 'Đang kích hoạt' : 'Tạm ngưng'}
          </Tag>
        </div>

        <Descriptions
          column={1}
          styles={{ label: { color: '#526760', fontWeight: 500 } }}
          items={[
            { key: 'price', label: 'Giá cơ bản / đêm', children: basePriceNode },
            {
              key: 'capacity',
              label: 'Sức chứa',
              children: `${roomType.maxAdults} người lớn · ${roomType.maxChildren} trẻ em`,
            },
            {
              key: 'description',
              label: 'Mô tả',
              children: roomType.description || 'Chưa có mô tả',
            },
          ]}
        />

        <RoomTypeImagesManager
          key={roomType.id}
          hotelId={hotelId}
          roomTypeId={roomType.id}
          readOnly={readOnly}
        />

        <section className="border-t border-[#dce7e3] pt-4 space-y-3" aria-label="Tiện ích chung của hạng phòng">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="rooms-modal-subheading">Tiện ích hạng phòng</h3>
            {!readOnly && (
              <Button
                onClick={onAmenities}
                className="!min-h-[44px] !px-4 !rounded-xl font-semibold"
              >
                Chỉnh tiện ích hạng phòng
              </Button>
            )}
          </div>
          <p className="text-sm text-[#526760] text-pretty m-0">
            Áp dụng chung cho mọi phòng vật lý thuộc hạng này.
          </p>
          <RoomTypeAmenitiesSummary hotelId={hotelId} roomTypeId={roomType.id} />
        </section>
      </div>

      <div className="hotel-rooms-modal-footer">
        <Button
          onClick={onViewRooms}
          className="!min-h-[44px] !px-4 !rounded-xl font-semibold mr-auto"
        >
          Xem phòng vật lý thuộc hạng
        </Button>
        <Button
          onClick={onClose}
          className="!min-h-[44px] !px-4 !rounded-xl font-semibold"
        >
          Đóng
        </Button>
        {!readOnly && (
          <Button
            type="primary"
            onClick={onEdit}
            className="!min-h-[44px] !px-4 !bg-[#0b5f53] hover:!bg-[#08473e] !rounded-xl font-semibold"
          >
            Chỉnh sửa hạng phòng
          </Button>
        )}
      </div>
    </Modal>
  )
}

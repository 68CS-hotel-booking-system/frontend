import { Descriptions } from 'antd'
import type { ManagementHotelDetail } from '../model/hotel'

export function HotelProfileReadOnly({ hotel, reason }: { hotel: ManagementHotelDetail; reason: string }) {
  return (
    <section className="space-y-4" aria-label="Thông tin khách sạn chỉ đọc">
      <div className="rounded-xl border border-[#dce7e3] bg-[#f7faf9] px-4 py-3 text-sm text-[#354c47]">
        <strong className="font-semibold text-[#13221f]">Hồ sơ chỉ đọc: </strong>
        <span>{reason}</span>
      </div>

      <div className="rounded-xl border border-[#dce7e3] bg-white p-5">
        <Descriptions
          bordered
          column={{ xs: 1, sm: 1, md: 2 }}
          items={[
            { key: 'name', label: 'Tên khách sạn', children: hotel.name },
            { key: 'address', label: 'Địa chỉ', children: hotel.address },
            {
              key: 'phone',
              label: 'Điện thoại liên hệ',
              children: <span className="tabular-nums">{hotel.contactPhone || 'Chưa khai báo'}</span>,
            },
            {
              key: 'email',
              label: 'Email liên hệ',
              children: <span className="break-all">{hotel.contactEmail || 'Chưa khai báo'}</span>,
            },
            {
              key: 'checkin',
              label: 'Giờ nhận phòng',
              children: <span className="font-mono tabular-nums">{hotel.checkInTime}</span>,
            },
            {
              key: 'checkout',
              label: 'Giờ trả phòng',
              children: <span className="font-mono tabular-nums">{hotel.checkOutTime}</span>,
            },
            {
              key: 'description',
              label: 'Giới thiệu',
              span: 2,
              children: <p className="whitespace-pre-wrap m-0">{hotel.description || 'Chưa có mô tả'}</p>,
            },
          ]}
        />
      </div>
    </section>
  )
}

import { Button, Pagination, Table } from 'antd'
import { reviewDate, type ReviewSummary } from '../model/review-request'
import { ReviewStatusTag } from './ReviewStatusTag'
import './review-requests.css'

export function ReviewRequestsList({
  rows,
  page,
  size,
  total,
  onPageChange,
  onOpen,
  mode = 'admin-queue',
}: {
  rows: ReviewSummary[]
  page: number
  size: number
  total: number
  onPageChange: (page: number, size: number) => void
  onOpen: (id: string) => void
  mode?: 'single-hotel' | 'admin-queue'
}) {
  const isSingleHotel = mode === 'single-hotel'

  return (
    <div className="review-requests-list">
      {/* Desktop Table */}
      <div className="hidden md:block">
        <Table
          dataSource={rows}
          rowKey="id"
          pagination={false}
          scroll={{ x: 'max-content' }}
          onRow={(record) => ({
            onClick: () => onOpen(record.id),
            className: 'cursor-pointer',
          })}
          columns={[
            {
              title: isSingleHotel ? 'Lần gửi' : 'Khách sạn',
              key: 'hotel',
              render: (_, row, index) => {
                const sequenceNumber = Math.max(1, total - (page * size + index))
                return (
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        onOpen(row.id)
                      }}
                      className="font-semibold text-sm text-[#12211d] hover:text-[#0b5f53] hover:underline bg-transparent border-0 p-0 cursor-pointer text-left tabular-nums"
                    >
                      {isSingleHotel ? `Lần #${sequenceNumber}` : row.hotelName}
                    </button>
                    {row.reason && (
                      <p className="text-xs text-[#9b2c22] line-clamp-2 mt-1 mb-0">
                        Lý do: {row.reason}
                      </p>
                    )}
                  </div>
                )
              },
            },
            {
              title: 'Thời gian gửi',
              dataIndex: 'submittedAt',
              width: 155,
              render: (value: string) => (
                <span className="text-xs text-[#344a44] tabular-nums whitespace-nowrap">
                  {reviewDate(value)}
                </span>
              ),
            },
            {
              title: 'Thời gian duyệt',
              dataIndex: 'reviewedAt',
              width: 155,
              render: (value: string | null) => (
                <span className="text-xs text-[#5f736e] tabular-nums whitespace-nowrap">
                  {value ? reviewDate(value) : 'Chưa xét duyệt'}
                </span>
              ),
            },
            {
              title: 'Trạng thái',
              key: 'status',
              width: 120,
              render: (_, row) => <ReviewStatusTag status={row.status} />,
            },
            {
              title: 'Thao tác',
              key: 'action',
              width: 125,
              fixed: 'right',
              align: 'right',
              render: (_, row) => (
                <Button
                  type="link"
                  onClick={(e) => {
                    e.stopPropagation()
                    onOpen(row.id)
                  }}
                  className="!px-0 !font-medium !text-[#0b5f53] hover:!text-[#08473e] text-xs"
                >
                  {isSingleHotel ? 'Xem bản chụp →' : 'Xem hồ sơ →'}
                </Button>
              ),
            },
          ]}
        />
      </div>

      {/* Mobile Stacked List */}
      <div className="md:hidden divide-y divide-[#edf2f0]">
        {rows.map((row, index) => {
          const sequenceNumber = Math.max(1, total - (page * size + index))
          return (
            <article key={row.id} className="p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onOpen(row.id)}
                  className="text-sm font-semibold text-[#12211d] hover:text-[#0b5f53] bg-transparent border-0 p-0 cursor-pointer text-left tabular-nums"
                >
                  {isSingleHotel ? `Lần #${sequenceNumber}` : row.hotelName}
                </button>
                <ReviewStatusTag status={row.status} />
              </div>

              <div className="text-xs text-[#5f736e] tabular-nums space-y-0.5">
                <p className="m-0">Gửi lúc: {reviewDate(row.submittedAt)}</p>
                <p className="m-0">
                  Duyệt: {row.reviewedAt ? reviewDate(row.reviewedAt) : 'Chưa xét duyệt'}
                </p>
              </div>

              {row.reason && (
                <p className="text-xs text-[#9b2c22] whitespace-pre-wrap break-words m-0">
                  <strong>Lý do: </strong>
                  {row.reason}
                </p>
              )}

              <div>
                <button
                  type="button"
                  onClick={() => onOpen(row.id)}
                  className="text-xs font-semibold text-[#0b5f53] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                >
                  {isSingleHotel ? 'Xem bản chụp →' : 'Xem hồ sơ →'}
                </button>
              </div>
            </article>
          )
        })}
      </div>

      {total > size && (
        <div className="px-4 py-3 border-t border-[#edf2f0] flex justify-end">
          <Pagination
            current={page + 1}
            pageSize={size}
            total={total}
            onChange={(next, nextSize) => onPageChange(next - 1, nextSize)}
            showSizeChanger={false}
          />
        </div>
      )}
    </div>
  )
}

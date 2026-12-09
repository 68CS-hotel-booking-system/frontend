import { useState } from 'react'
import { useSearchParams, Link } from 'react-router'
import { Alert, App, Button, Descriptions, Drawer, Input, Select, Table, Tag } from 'antd'
import { useCurrentUser } from '@/features/auth'
import { ApiError, errorMessage } from '@/shared/api/api-error'
import { PageHeader } from '@/shared/ui/PageHeader'
import { PageLoading } from '@/shared/ui/PageLoading'
import { ErrorState } from '@/shared/ui/ErrorState'
import { checkoutMoney } from '@/features/bookings'
import { type Refund, type RefundStatus } from '../api/refund-api'
import { useRefund, useRefunds, useProcessRefund } from '../hooks/use-refunds'
import '../refunds.css'

const labels: Record<RefundStatus, string> = { PENDING: 'Chờ hoàn tiền', PROCESSING: 'Đang xử lý', COMPLETED: 'Đã hoàn tiền' }
const colors = { PENDING: 'orange', PROCESSING: 'blue', COMPLETED: 'green' }
const date = (value: string) => new Date(value).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })

export function RefundWorkspace({ management = false }: { management?: boolean }) {
  const { currentUser } = useCurrentUser()
  return <RefundQueue key={`${currentUser?.id}-${management}`} management={management} />
}

function RefundQueue({ management }: { management: boolean }) {
  const [search, setSearch] = useSearchParams()
  const [page, setPage] = useState(0)
  const [status, setStatus] = useState<RefundStatus>()
  const [keyword, setKeyword] = useState('')
  const [selected, setSelected] = useState<string>()
  const bookingId = search.get('bookingId') || undefined
  const query = useRefunds(management, { page, size: 10, status, keyword, bookingId })
  return <div className="refund-workspace">
    {management && <PageHeader title="Quản lý hoàn tiền" description="Theo dõi và xác nhận hoàn tiền cho các đơn hủy." />}
    <section className={management ? 'surface-card' : undefined} aria-label="Danh sách hoàn tiền">
      <div className="refund-toolbar">
        <div className="refund-filter"><label htmlFor="refund-status">Trạng thái</label><Select id="refund-status" allowClear placeholder="Tất cả trạng thái" value={status}
          options={Object.entries(labels).map(([value, label]) => ({ value, label }))} onChange={value => { setStatus(value); setPage(0) }} /></div>
        <Input.Search aria-label="Tìm yêu cầu hoàn tiền" placeholder="Mã đặt phòng hoặc tên người đặt" allowClear maxLength={100} enterButton="Tìm"
          onSearch={value => { setKeyword(value.trim()); setPage(0) }} />
        <Button loading={query.isFetching} onClick={() => void query.refetch()}>Làm mới</Button>
      </div>
      {bookingId && <p>Đang lọc theo đơn đặt phòng. <Button type="link" onClick={() => { const next = new URLSearchParams(search); next.delete('bookingId'); setSearch(next); setPage(0) }}>Xem tất cả yêu cầu</Button></p>}
      <p className="muted" aria-live="polite">{query.data ? `${query.data.totalElements} yêu cầu hoàn tiền` : 'Đang tải yêu cầu hoàn tiền…'}</p>
      <p className="refund-mobile-hint">Vuốt ngang để xem đầy đủ thông tin.</p>
      {query.isError ? <ErrorState error={query.error} onRetry={() => void query.refetch()} /> : <Table<Refund> rowKey="id" loading={query.isPending} dataSource={query.data?.content ?? []}
        scroll={query.data?.content?.length ? { x: 'max-content' } : undefined} locale={{ emptyText: 'Chưa có yêu cầu hoàn tiền phù hợp.' }}
        pagination={{ current: page + 1, pageSize: 10, total: query.data?.totalElements ?? 0, showSizeChanger: false, onChange: value => setPage(value - 1) }} columns={[
          { title: 'Đơn / Khách sạn', render: (_, row) => <><button className="refund-link" type="button" onClick={() => setSelected(row.id)}>{row.bookingCode}</button><div>{row.hotelName}</div></> },
          { title: 'Số tiền hoàn', width: 135, align: 'right', render: (_, row) => <strong className="refund-money">{checkoutMoney(row.amount, row.currency)}</strong> },
          { title: 'Trạng thái', width: 135, render: (_, row) => <Tag className={`refund-status-${row.status}`} color={colors[row.status]}>{labels[row.status]}</Tag> },
          { title: 'Ngày ghi nhận', width: 165, render: (_, row) => date(row.createdAt) },
          { title: 'Thao tác', width: 120, fixed: 'right', render: (_, row) => <Button onClick={() => setSelected(row.id)}>Xem chi tiết</Button> },
        ]} />}
    </section>
    <Drawer open={Boolean(selected)} title="Chi tiết hoàn tiền" size={560} onClose={() => setSelected(undefined)} destroyOnHidden>
      {selected && <RefundDetail key={selected} id={selected} management={management} />}
    </Drawer>
  </div>
}

export function RefundDetail({ id, management }: { id: string; management: boolean }) {
  const query = useRefund(management, id)
  const data = query.data
  if (query.isPending) return <PageLoading />
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />
  if (!data) return null

  const hasHistorySection = Boolean(data.customerNote) || data.history.length > 0

  return <div className="refund-detail">
    <div className="refund-summary-card">
      <div className="refund-heading">
        <h2>{data.bookingCode}</h2>
        <Tag className={`refund-status-${data.status}`} color={colors[data.status]}>{labels[data.status]}</Tag>
      </div>
      <p className="refund-hotel-name">{data.hotelName}</p>
      <p className="refund-total">{checkoutMoney(data.amount, data.currency)}</p>
    </div>

    <Descriptions column={1} size="small" items={[
      { key: 'name', label: 'Người đặt', children: data.bookerName || '—' },
      { key: 'phone', label: 'Điện thoại', children: data.bookerPhone },
      { key: 'email', label: 'Email', children: data.bookerEmail || '—' },
      { key: 'reason', label: 'Lý do', children: data.reason === 'CUSTOMER_CANCELLATION' ? 'Khách hủy đặt phòng' : 'Thanh toán chưa xác nhận đơn' },
      ...(data.originalTransactionNo ? [{ key: 'origTxn', label: 'Mã GD VNPay', children: data.originalTransactionNo }] : []),
      { key: 'created', label: 'Ngày tạo', children: date(data.createdAt) },
      ...(data.completedAt ? [{ key: 'completed', label: 'Đã hoàn lúc', children: date(data.completedAt) }] : []),
      ...(data.settlementReference ? [{ key: 'ref', label: 'Mã xác nhận', children: data.settlementReference }] : []),
    ]} />

    {hasHistorySection && (
      <div className="refund-history-section">
        <h3>Ghi chú xử lý</h3>
        {data.customerNote && <p className="refund-prose">{data.customerNote}</p>}
        {data.history.length > 0 && (
          <ol className="refund-history">
            {data.history.map(action => (
              <li key={action.id}>
                <div className="refund-history-meta">
                  <strong>{labels[action.toStatus]}</strong>
                  <time dateTime={action.createdAt}>{date(action.createdAt)}</time>
                </div>
                <p className="refund-prose">{action.note}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
    )}

    {data.canProcess && data.status !== 'COMPLETED' ? (
      <ConfirmRefundBox key={`${id}-${data.version}`} data={data} refreshing={query.isFetching} onReload={() => void query.refetch()} />
    ) : (
      data.status !== 'COMPLETED' && <Alert type="info" showIcon title="Chờ Admin xác nhận hoàn tiền" />
    )}

    {!management && <Link to="/my-bookings" className="refund-back-link">Xem đặt phòng của tôi</Link>}
  </div>
}

function ConfirmRefundBox({ data, refreshing, onReload }: { data: Refund; refreshing: boolean; onReload: () => void }) {
  const mutation = useProcessRefund(data.id)
  const { message } = App.useApp()
  const [note, setNote] = useState('')
  const conflict = mutation.error instanceof ApiError && mutation.error.status === 409
  const disabled = refreshing || conflict || mutation.isPending

  async function confirm() {
    if (disabled) return
    try {
      await mutation.mutateAsync({ values: { status: 'COMPLETED', reference: '', note: note.trim() }, version: data.version })
      void message.success('Đã xác nhận hoàn tiền.')
    } catch { /* Display API error inline for review. */ }
  }

  return (
    <div className="refund-confirm-box" aria-label="Xác nhận hoàn tiền">
      <div className="refund-confirm-field">
        <label htmlFor="refund-note">Ghi chú (tùy chọn)</label>
        <Input
          id="refund-note"
          maxLength={1000}
          placeholder="VD: Đã chuyển khoản hoàn tiền cho khách"
          value={note}
          onChange={event => setNote(event.target.value)}
          disabled={mutation.isPending || refreshing}
        />
      </div>
      {mutation.isError && (
        <Alert
          type="error"
          showIcon
          title="Chưa xác nhận được hoàn tiền"
          description={errorMessage(mutation.error)}
          action={conflict ? <Button size="small" onClick={() => { mutation.reset(); onReload() }}>Tải lại</Button> : undefined}
        />
      )}
      <Button type="primary" block size="large" loading={mutation.isPending} disabled={disabled} onClick={() => void confirm()}>
        Xác nhận đã hoàn tiền
      </Button>
    </div>
  )
}

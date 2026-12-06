import '@/shared/styles/admin-overview.css'
import type { CSSProperties } from 'react'
import { Alert, Button, Table, Tag } from 'antd'
import { ArrowRightOutlined, ReloadOutlined } from '@ant-design/icons'
import { Link } from 'react-router'
import { errorMessage } from '@/shared/api/api-error'
import { PageLoading } from '@/shared/ui/PageLoading'
import { useFinanceDashboard } from '../hooks/use-finance-dashboard'
import { contractSalesLabels, isContractEndingSoon } from '../model/contract-status'
import { RevenueCharts } from './RevenueCharts'

const money = (value: number) =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value)

function formatUpdatedTime(timestamp: number) {
  if (!timestamp) return null
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestamp))
}

function formatSharePercent(part: number, total: number) {
  if (total <= 0) return '0%'
  const pct = (part / total) * 100
  return `${pct >= 10 || pct === 0 ? pct.toFixed(0) : pct.toFixed(1)}%`
}

export function RevenueDashboard({ variant = 'full' }: { variant?: 'full' | 'overview' }) {
  const { query, isAdmin, canView, isChecking } = useFinanceDashboard()

  if (isChecking) {
    return (
      <div className="console-card p-6" aria-busy="true">
        <PageLoading />
      </div>
    )
  }

  if (!canView) return null

  const isOverview = variant === 'overview'
  const updatedTime = formatUpdatedTime(query.dataUpdatedAt)
  const data = query.data
  const splitTotal = data ? data.platformAmount + data.ownerAmount : 0
  const primaryValue = data ? (isAdmin ? data.platformAmount : data.ownerAmount) : 0

  const supportingBalances = data
    ? [
        {
          label: isAdmin ? 'Khoản owner được hưởng' : 'Hoa hồng nền tảng được trừ',
          value: isAdmin ? data.ownerAmount : data.platformAmount,
          hint: isAdmin ? 'Tổng phần đối tác được ghi nhận' : 'Tính theo tỷ lệ chốt lúc đặt phòng',
        },
        {
          label: 'Doanh thu lưu trú hoàn thành',
          value: data.completedAmount,
          hint: 'Tổng tiền từ các đơn đã trả phòng',
        },
        {
          label: 'Tiền khách đã thanh toán',
          value: data.collectedAmount,
          hint: 'Khoản nền tảng đang thu hộ khách',
        },
      ]
    : []

  const compactCards = data
    ? [
        {
          label: isAdmin ? 'Doanh thu nền tảng' : 'Doanh thu của bạn',
          value: primaryValue,
          hint: isAdmin ? 'Tổng hoa hồng sau đơn đã trả phòng' : 'Phần bạn hưởng sau khi trừ hoa hồng',
        },
        ...supportingBalances,
      ]
    : []

  const explanationCopy =
    'Hoa hồng và khoản owner được hưởng chỉ tính từ đơn đã trả phòng, theo tỷ lệ lưu lúc đặt. Đơn hủy trước nhận phòng không phát sinh khoản chia. Tiền khách đã thanh toán là khoản nền tảng thu hộ. Tiền còn lại sau hoàn = tiền khách đã thanh toán − tiền đã hoàn; vẫn bao gồm khoản đang chờ hoàn. Chi trả owner thực hiện ngoài hệ thống.'

  const formulaCopy =
    'Hoa hồng = tiền phòng sau giảm giá × rate hợp đồng, làm tròn đến đồng cho từng đơn rồi cộng vào báo cáo. Khoản owner = tổng tiền đơn − hoa hồng.'

  if (isOverview) {
    return (
      <section
        className="console-card admin-finance-panel min-w-0 p-5 sm:p-6 space-y-5"
        aria-labelledby="revenue-title"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="revenue-title" className="finance-panel-title">
              Doanh thu &amp; hoa hồng
            </h2>
            <p className="text-xs text-admin-muted mt-1 mb-0">
              Toàn bộ thời gian · {isAdmin ? 'Tất cả khách sạn' : 'Theo hợp đồng của bạn'}
              {updatedTime ? ` · Cập nhật lúc ${updatedTime}` : ''}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/finance"
              className="overview-inline-link min-h-[36px] inline-flex items-center gap-1.5 text-xs px-2"
            >
              <span>Xem chi tiết tài chính</span>
              <ArrowRightOutlined aria-hidden="true" className="text-[10px]" />
            </Link>
            <Button
              icon={<ReloadOutlined aria-hidden="true" />}
              loading={query.isFetching}
              onClick={() => void query.refetch()}
              className="!min-h-[40px] !rounded-[10px]"
            >
              Làm mới doanh thu
            </Button>
          </div>
        </div>

        {query.isPending ? (
          <PageLoading />
        ) : query.isError && !data ? (
          <Alert
            type="error"
            showIcon
            title="Chưa tải được doanh thu"
            description={errorMessage(query.error)}
            action={
              <Button size="small" loading={query.isFetching} onClick={() => void query.refetch()}>
                Thử lại
              </Button>
            }
          />
        ) : data ? (
          <>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 m-0">
              {compactCards.map(({ label, value, hint }) => (
                <div key={label} className="min-w-0 rounded-xl border border-admin-border bg-admin-surface-soft p-4">
                  <dt className="text-xs font-medium text-admin-muted">{label}</dt>
                  <dd className="m-0 mt-2 break-words text-2xl font-semibold tabular-nums text-admin-ink">
                    {money(value)}
                  </dd>
                  <p className="text-[11px] text-admin-muted mt-1.5 mb-0">{hint}</p>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-admin-border text-xs">
              <Link to="/refunds" className="overview-inline-link inline-flex items-center gap-1">
                <span>Xem các khoản hoàn tiền</span>
                <ArrowRightOutlined aria-hidden="true" className="text-[10px]" />
              </Link>
              <Link to="/finance" className="overview-inline-link inline-flex items-center gap-1">
                <span>Mở bảng phân chia &amp; hợp đồng đầy đủ</span>
                <ArrowRightOutlined aria-hidden="true" className="text-[10px]" />
              </Link>
            </div>
          </>
        ) : null}
      </section>
    )
  }

  return (
    <div className="admin-finance-panel min-w-0 space-y-6">
      {/* Band 1: Executive Financial Ledger */}
      <section className="console-card p-5 sm:p-6 space-y-5" aria-labelledby="revenue-title">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="revenue-title" className="finance-panel-title">
              Bảng cân đối doanh thu &amp; hoa hồng
            </h2>
            <p className="text-xs text-admin-muted mt-1 mb-0">
              Toàn bộ thời gian · {isAdmin ? 'Tất cả khách sạn' : 'Theo hợp đồng của bạn'}
              {updatedTime ? ` · Cập nhật lúc ${updatedTime}` : ''}
            </p>
          </div>

          <Button
            icon={<ReloadOutlined aria-hidden="true" />}
            loading={query.isFetching}
            onClick={() => void query.refetch()}
            className="!min-h-[40px] !rounded-[10px]"
          >
            Làm mới doanh thu
          </Button>
        </div>

        {query.isPending ? (
          <PageLoading />
        ) : query.isError && !data ? (
          <Alert
            type="error"
            showIcon
            title="Chưa tải được doanh thu"
            description={errorMessage(query.error)}
            action={
              <Button size="small" loading={query.isFetching} onClick={() => void query.refetch()}>
                Thử lại
              </Button>
            }
          />
        ) : data ? (
          <>
            {query.isError && (
              <Alert
                type="warning"
                showIcon
                title="Không làm mới được dữ liệu mới nhất — đang hiển thị số liệu gần nhất"
                description={errorMessage(query.error)}
                action={
                  <Button size="small" loading={query.isFetching} onClick={() => void query.refetch()}>
                    Thử lại
                  </Button>
                }
              />
            )}

            <dl className="grid grid-cols-1 lg:grid-cols-12 gap-4 m-0 items-stretch">
              {/* Primary Role Revenue Highlight */}
              <div
                className="lg:col-span-5 rounded-xl border border-admin-teal-border bg-admin-teal-tint p-5 flex flex-col justify-between gap-4 dash-enter"
                style={{ '--dash-delay': '0ms' } as CSSProperties}
              >
                <div className="flex items-start justify-between gap-2">
                  <dt className="text-sm font-semibold text-admin-teal-dark">
                    {isAdmin ? 'Doanh thu nền tảng' : 'Doanh thu của bạn'}
                  </dt>
                  {splitTotal > 0 && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white text-admin-teal border border-admin-teal-border tabular-nums">
                      {formatSharePercent(primaryValue, splitTotal)} tỷ trọng chia
                    </span>
                  )}
                </div>
                <dd className="m-0 text-3xl font-bold tabular-nums text-admin-teal-dark break-words tracking-tight">
                  {money(primaryValue)}
                </dd>
                <p className="text-xs text-admin-ink-2 m-0 leading-relaxed">
                  {isAdmin
                    ? 'Tổng hoa hồng nền tảng ghi nhận từ các đơn đã trả phòng.'
                    : 'Phần đối tác được hưởng sau khi khấu trừ tỷ lệ hoa hồng hợp đồng.'}
                </p>
              </div>

              {/* Supporting Financial Balances as Flat Ledger Rows */}
              <div
                className="lg:col-span-7 rounded-xl border border-admin-border bg-white divide-y divide-admin-border dash-enter"
                style={{ '--dash-delay': '50ms' } as CSSProperties}
              >
                {supportingBalances.map(({ label, value, hint }) => (
                  <div
                    key={label}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                  >
                    <div className="min-w-0">
                      <dt className="text-xs font-semibold text-admin-ink">{label}</dt>
                      <p className="text-[11px] text-admin-muted mt-0.5 mb-0">{hint}</p>
                    </div>
                    <dd className="m-0 text-lg font-semibold tabular-nums text-admin-ink shrink-0">
                      {money(value)}
                    </dd>
                  </div>
                ))}
              </div>
            </dl>
          </>
        ) : null}
      </section>

      {data && (
        <>
          {/* Band 2: Reconciliation Equation Strip */}
          <section
            className="console-card p-5 sm:p-6 space-y-4 dash-enter"
            style={{ '--dash-delay': '80ms' } as CSSProperties}
            aria-label="Đối soát thu hộ và hoàn tiền"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-admin-border">
              <div>
                <h3 className="finance-card-title">Đối soát thu hộ &amp; hoàn tiền</h3>
                <p className="text-xs text-admin-muted mt-0.5 mb-0">
                  Cân đối dòng tiền khách đã thanh toán qua nền tảng và các khoản hoàn trả
                </p>
              </div>
              <Link
                to="/refunds"
                className="overview-inline-link min-h-[32px] inline-flex items-center gap-1 text-xs"
              >
                <span>Xem các khoản hoàn tiền</span>
                <ArrowRightOutlined aria-hidden="true" className="text-[10px]" />
              </Link>
            </div>

            <dl className="grid grid-cols-1 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-admin-border rounded-xl border border-admin-border bg-admin-surface-soft m-0">
              <div className="p-4 min-w-0">
                <dt className="text-xs text-admin-muted">Tiền khách đã thanh toán</dt>
                <dd className="m-0 mt-1.5 text-lg font-semibold tabular-nums text-admin-ink">
                  {money(data.collectedAmount)}
                </dd>
              </div>
              <div className="p-4 min-w-0">
                <dt className="text-xs text-admin-muted">
                  <span className="finance-eq-op" aria-hidden="true">−</span> Đã hoàn cho khách
                </dt>
                <dd className="m-0 mt-1.5 text-lg font-semibold tabular-nums text-admin-ink">
                  {money(data.refundedAmount)}
                </dd>
              </div>
              <div className="p-4 min-w-0 bg-white md:rounded-none">
                <dt className="text-xs font-semibold text-admin-teal-dark">
                  <span className="finance-eq-op" aria-hidden="true">=</span> Tiền còn lại sau hoàn
                </dt>
                <dd className="m-0 mt-1.5 text-lg font-bold tabular-nums text-admin-teal-dark">
                  {money(data.netCollectedAmount)}
                </dd>
              </div>
              <div className="p-4 min-w-0">
                <dt className="text-xs text-admin-muted">Đang chờ / xử lý hoàn</dt>
                <dd
                  className={`m-0 mt-1.5 text-lg font-semibold tabular-nums ${
                    data.pendingRefundAmount > 0 ? 'text-admin-warning-ink' : 'text-admin-ink'
                  }`}
                >
                  {money(data.pendingRefundAmount)}
                </dd>
              </div>
            </dl>

            {data.missingCommissionCount > 0 && (
              <Alert
                type="warning"
                showIcon
                title={`${data.missingCommissionCount} đơn hoàn thành chưa có dữ liệu hoa hồng`}
                description="Các đơn này được tính vào doanh thu lưu trú nhưng chưa được tính vào khoản chia cho nền tảng và owner."
              />
            )}
          </section>

          {/* Band 3: Visual Analytics Charts (exclusive to /finance) */}
          <RevenueCharts data={data} isAdmin={isAdmin} />

          {/* Band 4: Accounting Tables & Calculation Convention */}
          <section className="console-card p-5 sm:p-6 space-y-6">
            <div className="rounded-xl border border-admin-border bg-admin-surface-soft p-4 space-y-2">
              <p className="text-xs text-admin-muted leading-relaxed m-0">{explanationCopy}</p>
              <details>
                <summary className="cursor-pointer text-xs font-semibold text-admin-teal focus-visible:outline-2 focus-visible:outline-admin-teal focus-visible:outline-offset-4">
                  Cách tính phân chia
                </summary>
                <p className="text-xs text-admin-muted mt-2 mb-0">{formulaCopy}</p>
              </details>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="finance-card-title">Phân chia theo hợp đồng</h3>
                  <p className="text-xs text-admin-muted mt-1 mb-0">
                    Tỷ lệ hoa hồng được lưu lúc đặt phòng. Gia hạn hoặc thay đổi chủ khách sạn không làm thay đổi khoản chia đã chốt.
                  </p>
                </div>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-admin-surface-soft text-admin-muted border border-admin-border tabular-nums">
                  {data.contracts.length} hợp đồng
                </span>
              </div>
              <p className="text-xs text-admin-muted sm:hidden m-0">
                Vuốt ngang bảng để xem đầy đủ các khoản chia.
              </p>
              <Table
                rowKey={(row) => `${row.contractId}-${row.commissionRate}`}
                size="small"
                scroll={{ x: 1010 }}
                dataSource={data.contracts}
                pagination={{ pageSize: 5, showSizeChanger: false }}
                locale={{
                  emptyText: (
                    <span className="text-admin-muted">
                      Chưa có đơn đã trả phòng có dữ liệu phân chia theo hợp đồng.
                    </span>
                  ),
                }}
                columns={[
                  {
                    title: 'Hợp đồng / Khách sạn',
                    width: 230,
                    render: (_, row) => (
                      <div className="space-y-1 break-words">
                        <div>
                          {row.canManageHotel ? (
                            <Link
                              className="overview-inline-link font-mono break-words"
                              to={`/contracts?hotelId=${row.hotelId}`}
                            >
                              {row.contractCode}
                            </Link>
                          ) : (
                            <strong className="font-mono break-words">{row.contractCode}</strong>
                          )}
                        </div>
                        <div>{row.hotelName}</div>
                        {!row.canManageHotel && <Tag>Khách sạn đã đổi chủ</Tag>}
                      </div>
                    ),
                  },
                  {
                    title: 'Tỷ lệ hoa hồng',
                    width: 110,
                    align: 'right',
                    render: (_, row) => (
                      <span className="tabular-nums">
                        {new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(
                          row.commissionRate,
                        )}
                        %
                      </span>
                    ),
                  },
                  {
                    title: 'Đơn hoàn thành',
                    width: 100,
                    dataIndex: 'completedBookingCount',
                    align: 'right',
                    render: (count: number) => <span className="tabular-nums">{count}</span>,
                  },
                  {
                    title: 'Tiền phòng sau giảm',
                    width: 150,
                    dataIndex: 'basisAmount',
                    align: 'right',
                    render: (amount: number) => <span className="tabular-nums">{money(amount)}</span>,
                  },
                  {
                    title: 'Tổng tiền đơn',
                    width: 150,
                    dataIndex: 'completedAmount',
                    align: 'right',
                    render: (amount: number) => <span className="tabular-nums">{money(amount)}</span>,
                  },
                  {
                    title: 'Nền tảng hưởng',
                    width: 150,
                    dataIndex: 'platformAmount',
                    align: 'right',
                    render: (amount: number) => <span className="tabular-nums">{money(amount)}</span>,
                  },
                  {
                    title: 'Owner hưởng',
                    width: 150,
                    dataIndex: 'ownerAmount',
                    align: 'right',
                    render: (amount: number) => <span className="tabular-nums">{money(amount)}</span>,
                  },
                ]}
              />
            </div>

            <div className="pt-4 border-t border-admin-border space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="finance-card-title">Hợp đồng &amp; trạng thái mở bán</h3>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-admin-surface-soft text-admin-muted border border-admin-border tabular-nums">
                  {data.hotels.length} khách sạn
                </span>
              </div>
              <p className="text-xs text-admin-muted sm:hidden m-0">
                Vuốt ngang bảng để xem trạng thái hợp đồng.
              </p>
              <Table
                rowKey="hotelId"
                size="small"
                scroll={{ x: 640 }}
                dataSource={data.hotels}
                pagination={{ pageSize: 5, showSizeChanger: false }}
                locale={{
                  emptyText: (
                    <div className="py-2 space-y-1.5">
                      <div className="text-admin-muted">
                        Chưa có khách sạn đang thuộc quyền quản lý của bạn.
                      </div>
                      <Link to="/hotels" className="overview-inline-link text-xs">
                        Mở danh sách khách sạn
                      </Link>
                    </div>
                  ),
                }}
                columns={[
                  {
                    title: 'Khách sạn',
                    width: 180,
                    dataIndex: 'hotelName',
                    render: (name: string, hotel) => (
                      <Link to={`/hotels/${hotel.hotelId}`} className="overview-inline-link">
                        {name}
                      </Link>
                    ),
                  },
                  {
                    title: 'Hợp đồng',
                    width: 180,
                    render: (_, hotel) => (
                      <div className="flex flex-wrap gap-1">
                        <Tag color={hotel.contractStatus === 'EFFECTIVE' ? 'green' : 'orange'}>
                          {contractSalesLabels[hotel.contractStatus] ?? hotel.contractStatus}
                        </Tag>
                        {hotel.contractStatus === 'EFFECTIVE' &&
                          isContractEndingSoon(hotel.endsAt, query.dataUpdatedAt) && (
                            <Tag color="orange">Sắp hết hạn</Tag>
                          )}
                      </div>
                    ),
                  },
                  {
                    title: 'Mở bán',
                    width: 110,
                    render: (_, hotel) => (hotel.acceptingBookings ? 'Đang mở bán' : 'Đã ngừng bán'),
                  },
                  {
                    title: 'Đến ngày',
                    width: 110,
                    render: (_, hotel) => (
                      <span className="tabular-nums">
                        {hotel.endsAt ? new Date(hotel.endsAt).toLocaleDateString('vi-VN') : '—'}
                      </span>
                    ),
                  },
                  {
                    title: 'Thao tác',
                    width: 110,
                    render: (_, hotel) => (
                      <Link to={`/contracts?hotelId=${hotel.hotelId}`} className="overview-inline-link">
                        Xem hợp đồng
                      </Link>
                    ),
                  },
                ]}
              />
            </div>
          </section>
        </>
      )}
    </div>
  )
}

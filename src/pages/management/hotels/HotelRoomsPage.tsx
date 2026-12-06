import { useMemo, useState } from 'react'
import {
  AppstoreOutlined,
  BuildOutlined,
  EditOutlined,
  EllipsisOutlined,
  EyeOutlined,
  PlusOutlined,
  UserOutlined,
} from '@ant-design/icons'
import {
  Alert,
  App,
  Button,
  Dropdown,
  Form,
  Input,
  Modal,
  Pagination,
  Select,
  Table,
  Tag,
  Tabs,
} from 'antd'
import dayjs from 'dayjs'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { useCurrentUser } from '@/features/auth'
import { useHotelReviewRequests } from '@/features/hotel-review-requests'
import { HotelAmenitiesManager, useHotelWorkspace } from '@/features/hotels'
import {
  RoomOperationalStatusTag,
  roomReadinessOptions,
  readinessPatchStatus,
  EditRoomTypeModal,
  RoomTypeDetailsModal,
  buildRoomEditPayload,
  useManagementRoomMutations,
  useManagementRoomTypesQuery,
  useManagementRoomsQuery,
} from '@/features/rooms'
import type { ManagementRoom, ManagementRoomType } from '@/features/rooms'
import { EmptyState } from '@/shared/ui/EmptyState'
import { ErrorState } from '@/shared/ui/ErrorState'
import { PageHeader } from '@/shared/ui/PageHeader'
import { PageLoading } from '@/shared/ui/PageLoading'
import { formatCurrencyAmount } from '@/shared/lib/format'

export function HotelRoomsPage() {
  const { hotel, hotelId } = useHotelWorkspace()
  const { message, modal } = App.useApp()
  const navigate = useNavigate()
  const { isAdmin } = useCurrentUser()
  const latestReview = useHotelReviewRequests(hotelId, 0, 1, !isAdmin)
  const profileLocked = isAdmin || !latestReview.isSuccess || latestReview.data.content[0]?.status === 'PENDING'
  const { updateRoom } = useManagementRoomMutations(hotelId)
  const { roomId: linkedRoomTypeId } = useParams<{ roomId: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab: 'rooms' | 'types' =
    linkedRoomTypeId || searchParams.get('tab') === 'types' ? 'types' : 'rooms'
  const [detailRoomTypeId, setDetailRoomTypeId] = useState<string | null>(null)
  const [editTypeTab, setEditTypeTab] = useState<'info' | 'amenities'>('info')
  const [editRoomTab, setEditRoomTab] = useState<'info' | 'amenities'>('info')
  const [selectedRoomTypeId, setSelectedRoomTypeId] = useState<string | undefined>(
    searchParams.get('roomTypeId') ?? undefined,
  )

  const [currentPage, setCurrentPage] = useState(0)
  const [pageSize, setPageSize] = useState(20)

  // Queries
  const roomTypesQuery = useManagementRoomTypesQuery(hotelId)
  const roomTypes = useMemo(() => roomTypesQuery.data ?? [], [roomTypesQuery.data])

  const roomTypeById = useMemo(
    () => new Map(roomTypes.map((rt) => [rt.id, rt])),
    [roomTypes],
  )
  const roomTypeFilterOptions = useMemo(
    () => roomTypes.map((rt) => ({ value: rt.id, label: rt.name })),
    [roomTypes],
  )

  const roomsQuery = useManagementRoomsQuery(hotelId, {
    roomTypeId: selectedRoomTypeId,
    page: currentPage,
    size: pageSize,
  })
  const roomPage = roomsQuery.data
  const physicalRooms = roomPage?.items ?? []

  // Modal Sửa phòng vật lý
  const [editingRoom, setEditingRoom] = useState<ManagementRoom | null>(null)
  const [isUpdatingRoom, setIsUpdatingRoom] = useState(false)
  const [roomEditForm] = Form.useForm()

  // Modal Sửa loại phòng
  const [editingRoomType, setEditingRoomType] = useState<ManagementRoomType | null>(null)

  const switchTab = (nextTab: 'rooms' | 'types') => {
    const next = new URLSearchParams(searchParams)
    if (nextTab === 'types') next.set('tab', 'types')
    else next.delete('tab')

    if (linkedRoomTypeId) {
      const qs = next.toString()
      navigate(`/hotels/${hotelId}/rooms${qs ? `?${qs}` : ''}`, { replace: true })
    } else {
      setSearchParams(next, { replace: true })
    }
  }

  const selectedDetailId = linkedRoomTypeId ?? detailRoomTypeId
  const detailRoomType = selectedDetailId ? roomTypeById.get(selectedDetailId) : undefined

  const closeDetails = () => {
    setDetailRoomTypeId(null)
    if (linkedRoomTypeId) navigate(`/hotels/${hotelId}/rooms?tab=types`, { replace: true })
  }

  const viewRoomsForType = (typeId: string) => {
    setDetailRoomTypeId(null)
    setSelectedRoomTypeId(typeId)
    setCurrentPage(0)
    const next = new URLSearchParams(searchParams)
    next.delete('tab')
    next.set('roomTypeId', typeId)
    if (linkedRoomTypeId) {
      navigate(`/hotels/${hotelId}/rooms?${next.toString()}`, { replace: true })
    } else {
      setSearchParams(next, { replace: true })
    }
  }

  const editType = (type: ManagementRoomType, tab: 'info' | 'amenities') => {
    if (profileLocked) return
    setEditTypeTab(tab)
    setEditingRoomType(type)
  }

  const editRoom = (room: ManagementRoom, tab: 'info' | 'amenities') => {
    if (profileLocked) return
    setEditRoomTab(tab)
    setEditingRoom(room)
    roomEditForm.resetFields()
    roomEditForm.setFieldsValue({ roomNumber: room.roomNumber, floor: room.floor, status: room.readiness })
  }

  if (!hotel) return null

  const breadcrumbItems = [
    { label: 'Khách sạn', to: '/hotels' },
    { label: hotel.name, to: `/hotels/${hotelId}` },
    { label: 'Phòng' },
    { label: activeTab === 'rooms' ? 'Phòng vật lý' : 'Loại phòng' },
  ]

  const handleReadinessChange = async (roomId: string, newStatus: string) => {
    if (newStatus !== 'ready' && newStatus !== 'dirty') return
    try {
      await updateRoom.mutateAsync({ roomId, payload: { status: readinessPatchStatus(newStatus) } })
      message.success('Đã cập nhật trạng thái phòng!')
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Cập nhật trạng thái thất bại.')
    }
  }

  const renderReadinessSelect = (
    readiness: string,
    roomId: string,
    roomNumber: string,
    fullWidth = false,
  ) => (
    <Select
      disabled={isAdmin}
      aria-label={`Trạng thái phòng ${roomNumber}`}
      size="large"
      value={readiness}
      className={fullWidth ? 'w-full text-xs' : '!w-44 text-xs'}
      onChange={(newStatus) => void handleReadinessChange(roomId, newStatus)}
      options={roomReadinessOptions}
    />
  )

  const renderBasePrice = (value: number | undefined) => {
    if (value === undefined) {
      return <span className="text-xs text-[#526760]">Chưa tải được giá</span>
    }
    if (value > 0) {
      return <span className="font-semibold text-[#12211d] tabular-nums">{formatCurrencyAmount(value, 'VND')}</span>
    }
    return (
      <Tag color="warning" className="!m-0 !rounded-full font-semibold">
        Chưa thiết lập
      </Tag>
    )
  }

  // Handle submit Sửa phòng vật lý
  const handleSaveRoomEdit = async () => {
    if (!editingRoom) return
    try {
      const values = await roomEditForm.validateFields()
      setIsUpdatingRoom(true)
      await updateRoom.mutateAsync({ roomId: editingRoom.id, payload: buildRoomEditPayload(editingRoom, values) })
      message.success(`Đã cập nhật phòng ${values.roomNumber}!`)
      setEditingRoom(null)
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      message.error(error instanceof Error ? error.message : 'Cập nhật phòng thất bại.')
    } finally {
      setIsUpdatingRoom(false)
    }
  }

  const primaryCreatePath = `/hotels/${hotelId}/rooms/new?tab=${
    activeTab === 'rooms'
      ? roomTypes.length === 0
        ? 'room-type'
        : 'room'
      : 'room-type'
  }${activeTab === 'rooms' && selectedRoomTypeId ? `&roomTypeId=${selectedRoomTypeId}` : ''}`

  return (
    <div className="hotel-rooms-page w-full max-w-6xl mx-auto space-y-5">
      <PageHeader
        breadcrumbItems={breadcrumbItems}
        title="Quản lý buồng phòng &amp; Hạng phòng"
        description="Theo dõi danh sách các phòng vật lý thực tế, trạng thái sẵn sàng đón khách và các hạng phòng phục vụ kinh doanh."
        extra={
          <Button
            type="primary"
            disabled={profileLocked}
            icon={<PlusOutlined aria-hidden="true" />}
            onClick={() => navigate(primaryCreatePath)}
            className="!min-h-[44px] !px-4 !bg-[#0b5f53] hover:!bg-[#08473e] !rounded-xl font-semibold"
          >
            {activeTab === 'rooms'
              ? roomTypes.length === 0
                ? 'Thêm loại phòng trước'
                : 'Thêm phòng vật lý mới'
              : 'Thêm loại phòng mới'}
          </Button>
        }
      />

      {/* Tabs & Filter Bar */}
      <div className="bg-white p-3 sm:p-4 rounded-2xl border border-[#dce7e3] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 shadow-2xs">
        <div role="tablist" aria-label="Phân mục quản lý phòng" className="flex flex-wrap gap-2">
          <button
            type="button"
            role="tab"
            id="tab-rooms"
            aria-selected={activeTab === 'rooms'}
            aria-controls="panel-rooms"
            onClick={() => switchTab('rooms')}
            className={`rooms-tab-btn ${activeTab === 'rooms' ? 'is-active' : ''}`}
          >
            <BuildOutlined aria-hidden="true" />
            <span>Danh sách phòng vật lý ({roomPage?.totalItems ?? 0})</span>
          </button>

          <button
            type="button"
            role="tab"
            id="tab-types"
            aria-selected={activeTab === 'types'}
            aria-controls="panel-types"
            onClick={() => switchTab('types')}
            className={`rooms-tab-btn ${activeTab === 'types' ? 'is-active' : ''}`}
          >
            <AppstoreOutlined aria-hidden="true" />
            <span>Hạng / Loại phòng ({roomTypes.length})</span>
          </button>
        </div>

        {activeTab === 'rooms' && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full md:w-auto">
            <label htmlFor="rooms-filter-type" className="text-xs font-medium text-[#344a44] whitespace-nowrap">
              Lọc theo loại:
            </label>
            <Select
              id="rooms-filter-type"
              aria-label="Lọc phòng vật lý theo hạng phòng"
              allowClear
              placeholder="Tất cả loại phòng"
              value={selectedRoomTypeId}
              onChange={(value) => {
                setSelectedRoomTypeId(value)
                setCurrentPage(0)
              }}
              className="w-full sm:w-60"
              size="large"
              options={roomTypeFilterOptions}
            />
          </div>
        )}
      </div>

      <p className="text-sm text-[#526760] m-0" role="note">
        {activeTab === 'types'
          ? 'Hạng phòng: thông tin, giá cơ bản và tiện ích chung cho tất cả phòng thuộc hạng. Có thể cấu hình tiện ích ngay cả khi chưa tạo phòng vật lý.'
          : 'Phòng vật lý: quản lý từng số phòng và tiện ích bổ sung riêng. Tiện ích chung được kế thừa từ hạng phòng.'}
      </p>

      {!isAdmin && latestReview.isError && (
        <Alert
          showIcon
          type="warning"
          title="Chưa tải được trạng thái xét duyệt"
          description="Các thao tác sửa hồ sơ tạm khóa để tránh thay đổi bản đang chờ duyệt. Bạn vẫn có thể cập nhật trạng thái phòng."
          action={
            <Button
              className="!min-h-[44px] !px-4 !rounded-xl font-semibold"
              onClick={() => void latestReview.refetch()}
            >
              Thử lại
            </Button>
          }
        />
      )}

      {/* TAB 1: DANH SÁCH PHÒNG VẬT LÝ */}
      {activeTab === 'rooms' && (
        <div id="panel-rooms" role="tabpanel" aria-labelledby="tab-rooms">
          {roomsQuery.isPending ? (
            <PageLoading />
          ) : roomsQuery.isError ? (
            <ErrorState
              error={roomsQuery.error}
              onRetry={() => void roomsQuery.refetch()}
            />
          ) : physicalRooms.length === 0 ? (
            <div className="bg-white p-8 rounded-2xl border border-[#dce7e3] text-center shadow-2xs">
              {roomTypes.length === 0 ? (
                <EmptyState
                  title="Chưa có loại phòng nào"
                  description="Khách sạn cần có ít nhất 1 loại phòng (hạng phòng như Standard, Deluxe...) trước khi có thể khởi tạo các số phòng vật lý thực tế."
                  action={
                    <Button
                      type="primary"
                      disabled={profileLocked}
                      icon={<PlusOutlined aria-hidden="true" />}
                      onClick={() => navigate(`/hotels/${hotelId}/rooms/new?tab=room-type`)}
                      className="!min-h-[44px] !px-4 !bg-[#0b5f53] hover:!bg-[#08473e] !rounded-xl font-semibold mt-3"
                    >
                      Thêm loại phòng đầu tiên
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  title="Chưa có phòng vật lý nào"
                  description={
                    selectedRoomTypeId
                      ? 'Không có phòng nào thuộc loại phòng đã chọn.'
                      : 'Hãy tạo các số phòng vật lý thực tế của khách sạn (ví dụ: Phòng 101, 102...) để đưa vào vận hành đón khách.'
                  }
                  action={
                    <Button
                      type="primary"
                      disabled={profileLocked}
                      icon={<PlusOutlined aria-hidden="true" />}
                      onClick={() =>
                        navigate(
                          `/hotels/${hotelId}/rooms/new?tab=room${
                            selectedRoomTypeId ? `&roomTypeId=${selectedRoomTypeId}` : ''
                          }`,
                        )
                      }
                      className="!min-h-[44px] !px-4 !bg-[#0b5f53] hover:!bg-[#08473e] !rounded-xl font-semibold mt-3"
                    >
                      Thêm phòng vật lý mới
                    </Button>
                  }
                />
              )}
            </div>
          ) : (
            <>
              {/* Mobile Card View (< md) — Zero horizontal overflow */}
              <div className="md:hidden space-y-3">
                {physicalRooms.map((record) => {
                  const typeName =
                    roomTypeById.get(record.roomTypeId)?.name ?? record.roomTypeId.slice(0, 8)
                  return (
                    <article
                      key={record.id}
                      className="rounded-2xl border border-[#dce7e3] bg-white p-4 space-y-3 shadow-2xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-base font-bold text-[#12211d]">
                              Phòng {record.roomNumber}
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-[#eef3f1] text-[#344a44] font-medium">
                              {record.floor ? `Tầng ${record.floor}` : 'Chưa gán tầng'}
                            </span>
                          </div>
                          <div className="text-xs font-medium text-[#526760] mt-1">{typeName}</div>
                        </div>
                        <RoomOperationalStatusTag status={record.operationalStatus} />
                      </div>

                      <div className="text-xs text-[#526760] tabular-nums">
                        Từ {dayjs(record.operationalFrom).format('DD/MM/YYYY HH:mm')}
                        {record.operationalUntil
                          ? ` · Đến ${dayjs(record.operationalUntil).format('DD/MM/YYYY HH:mm')}`
                          : ''}
                      </div>

                      <div>{renderReadinessSelect(record.readiness, record.id, record.roomNumber, true)}</div>

                      <div className="pt-2.5 border-t border-[#edf2f0] flex flex-wrap gap-2">
                        <Button
                          disabled={profileLocked}
                          icon={<EditOutlined aria-hidden="true" />}
                          onClick={() => editRoom(record, 'info')}
                          className="!min-h-[44px] flex-1 !rounded-xl font-semibold"
                        >
                          Sửa phòng
                        </Button>
                        <Button
                          disabled={profileLocked}
                          icon={<AppstoreOutlined aria-hidden="true" />}
                          onClick={() => editRoom(record, 'amenities')}
                          className="!min-h-[44px] flex-1 !rounded-xl font-semibold"
                        >
                          Tiện ích riêng
                        </Button>
                      </div>
                    </article>
                  )
                })}

                {(roomPage?.totalItems ?? 0) > pageSize && (
                  <div className="flex justify-center pt-2">
                    <Pagination
                      current={currentPage + 1}
                      pageSize={pageSize}
                      total={roomPage?.totalItems ?? 0}
                      onChange={(page, size) => {
                        setCurrentPage(page - 1)
                        setPageSize(size)
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Desktop Table View (>= md) */}
              <div className="hidden md:block bg-white rounded-2xl border border-[#dce7e3] overflow-hidden shadow-2xs">
                <Table
                  scroll={{ x: 'max-content' }}
                  dataSource={physicalRooms}
                  rowKey="id"
                  pagination={{
                    current: currentPage + 1,
                    pageSize,
                    total: roomPage?.totalItems ?? 0,
                    showSizeChanger: true,
                    onChange: (page, size) => {
                      setCurrentPage(page - 1)
                      setPageSize(size)
                    },
                  }}
                  columns={[
                    {
                      title: 'Số phòng',
                      dataIndex: 'roomNumber',
                      key: 'roomNumber',
                      render: (roomNumber: string) => (
                        <span className="font-bold text-[#12211d] text-sm">{roomNumber}</span>
                      ),
                    },
                    {
                      title: 'Tầng',
                      dataIndex: 'floor',
                      key: 'floor',
                      render: (floor: string | null) => (
                        <span className="text-xs text-[#526760]">
                          {floor ? `Tầng ${floor}` : '—'}
                        </span>
                      ),
                    },
                    {
                      title: 'Loại phòng',
                      dataIndex: 'roomTypeId',
                      key: 'roomTypeId',
                      render: (roomTypeId: string) => {
                        const found = roomTypeById.get(roomTypeId)
                        return (
                          <span className="text-xs text-[#12211d] font-medium">
                            {found ? found.name : roomTypeId.slice(0, 8)}
                          </span>
                        )
                      },
                    },
                    {
                      title: 'Trạng thái phòng',
                      dataIndex: 'readiness',
                      key: 'readiness',
                      render: (readiness: string, record) =>
                        renderReadinessSelect(readiness, record.id, record.roomNumber),
                    },
                    {
                      title: 'Vận hành',
                      dataIndex: 'operationalFrom',
                      key: 'operationalFrom',
                      render: (_: string, record) => (
                        <div className="space-y-1">
                          <RoomOperationalStatusTag status={record.operationalStatus} />
                          <div className="text-xs text-[#526760] tabular-nums">
                            Từ {dayjs(record.operationalFrom).format('DD/MM/YYYY HH:mm')}
                            {record.operationalUntil && (
                              <>
                                <br />
                                Đến {dayjs(record.operationalUntil).format('DD/MM/YYYY HH:mm')}
                              </>
                            )}
                          </div>
                        </div>
                      ),
                    },
                    {
                      title: 'Thao tác',
                      width: 112,
                      key: 'action',
                      align: 'right',
                      render: (_, record) => (
                        <Dropdown
                          trigger={['click']}
                          placement="bottomRight"
                          menu={{
                            items: [
                              {
                                key: 'edit',
                                label: 'Sửa',
                                disabled: profileLocked,
                                icon: <EditOutlined aria-hidden="true" />,
                              },
                              {
                                key: 'amenities',
                                label: 'Tiện ích riêng',
                                disabled: profileLocked,
                                icon: <AppstoreOutlined aria-hidden="true" />,
                              },
                            ],
                            onClick: ({ key }) => {
                              if (key === 'edit') editRoom(record, 'info')
                              else if (key === 'amenities') editRoom(record, 'amenities')
                            },
                          }}
                        >
                          <Button
                            type="text"
                            icon={<EllipsisOutlined className="text-lg" aria-hidden="true" />}
                            aria-label={`Thao tác phòng ${record.roomNumber}`}
                            title="Thao tác phòng"
                            className="!w-11 !h-11 !rounded-xl inline-flex items-center justify-center"
                          />
                        </Dropdown>
                      ),
                    },
                  ]}
                />
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: HẠNG / LOẠI PHÒNG */}
      {activeTab === 'types' && (
        <div id="panel-types" role="tabpanel" aria-labelledby="tab-types">
          {roomTypesQuery.isPending ? (
            <PageLoading />
          ) : roomTypesQuery.isError ? (
            <ErrorState
              error={roomTypesQuery.error}
              onRetry={() => void roomTypesQuery.refetch()}
            />
          ) : roomTypes.length === 0 ? (
            <div className="bg-white p-8 rounded-2xl border border-[#dce7e3] text-center shadow-2xs">
              <EmptyState
                title="Chưa có loại phòng nào"
                description="Hãy tạo loại phòng đầu tiên để khách sạn có thể thiết lập giá và tạo phòng vật lý."
                action={
                  <Button
                    type="primary"
                    disabled={profileLocked}
                    icon={<PlusOutlined aria-hidden="true" />}
                    onClick={() => navigate(`/hotels/${hotelId}/rooms/new?tab=room-type`)}
                    className="!min-h-[44px] !px-4 !bg-[#0b5f53] hover:!bg-[#08473e] !rounded-xl font-semibold mt-3"
                  >
                    Thêm loại phòng mới
                  </Button>
                }
              />
            </div>
          ) : (
            <>
              {/* Mobile Card View (< md) — Zero horizontal overflow */}
              <div className="md:hidden space-y-3">
                {roomTypes.map((record) => (
                  <article
                    key={record.id}
                    className="rounded-2xl border border-[#dce7e3] bg-white p-4 space-y-3 shadow-2xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailRoomTypeId(record.id)}
                        className="rooms-card-title-btn text-left text-base font-bold bg-transparent border-0 p-0 min-h-[44px] flex items-center cursor-pointer"
                      >
                        {record.name}
                      </button>
                      <Tag
                        color={record.active ? 'success' : 'default'}
                        className="!m-0 !rounded-full text-xs font-semibold shrink-0"
                      >
                        {record.active ? 'Đang kích hoạt' : 'Tạm ngưng'}
                      </Tag>
                    </div>

                    {record.description && (
                      <p className="text-xs text-[#526760] m-0 line-clamp-2 leading-relaxed">
                        {record.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 text-[#344a44]">
                        <UserOutlined aria-hidden="true" />
                        <span>
                          {record.maxAdults} người lớn
                          {(record.maxChildren ?? 0) > 0 ? ` · ${record.maxChildren} trẻ em` : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[#526760]">Giá/đêm:</span>
                        {renderBasePrice(record.basePrice)}
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-[#edf2f0] flex flex-wrap gap-2">
                      <Button
                        icon={<EyeOutlined aria-hidden="true" />}
                        onClick={() => setDetailRoomTypeId(record.id)}
                        className="!min-h-[44px] flex-1 !rounded-xl font-semibold"
                      >
                        Chi tiết
                      </Button>
                      <Button
                        disabled={profileLocked}
                        icon={<EditOutlined aria-hidden="true" />}
                        onClick={() => editType(record, 'info')}
                        className="!min-h-[44px] flex-1 !rounded-xl font-semibold"
                      >
                        Chỉnh sửa
                      </Button>
                      {!profileLocked && record.active && (
                        <Button
                          type="primary"
                          icon={<PlusOutlined aria-hidden="true" />}
                          onClick={() =>
                            navigate(`/hotels/${hotelId}/rooms/new?tab=room&roomTypeId=${record.id}`)
                          }
                          className="!min-h-[44px] w-full !bg-[#0b5f53] hover:!bg-[#08473e] !rounded-xl font-semibold"
                        >
                          Thêm phòng thuộc hạng này
                        </Button>
                      )}
                    </div>
                  </article>
                ))}
              </div>

              {/* Desktop Table View (>= md) */}
              <div className="hidden md:block bg-white rounded-2xl border border-[#dce7e3] overflow-hidden shadow-2xs">
                <Table
                  scroll={{ x: 'max-content' }}
                  dataSource={roomTypes}
                  rowKey="id"
                  pagination={false}
                  columns={[
                    {
                      title: 'Tên loại phòng',
                      dataIndex: 'name',
                      key: 'name',
                      render: (name: string, record) => (
                        <div>
                          <Button
                            type="link"
                            onClick={() => setDetailRoomTypeId(record.id)}
                            className="!p-0 !min-h-[44px] !h-auto !whitespace-normal !text-left font-bold !text-[#12211d] hover:!text-[#0b5f53]"
                          >
                            {name}
                          </Button>
                          {record.description && (
                            <div className="text-xs text-[#526760] line-clamp-1">
                              {record.description}
                            </div>
                          )}
                        </div>
                      ),
                    },
                    {
                      title: 'Giá cơ bản / đêm',
                      dataIndex: 'basePrice',
                      key: 'basePrice',
                      render: (value: number | undefined) => renderBasePrice(value),
                    },
                    {
                      title: 'Sức chứa',
                      key: 'capacity',
                      render: (_, record) => (
                        <div className="text-xs text-[#344a44] flex items-center gap-1.5">
                          <UserOutlined aria-hidden="true" />
                          <span>{record.maxAdults} người lớn</span>
                          {(record.maxChildren ?? 0) > 0 && <span>· {record.maxChildren} trẻ em</span>}
                        </div>
                      ),
                    },
                    {
                      title: 'Trạng thái',
                      dataIndex: 'active',
                      key: 'active',
                      render: (active: boolean) => (
                        <Tag
                          color={active ? 'success' : 'default'}
                          className="!m-0 !rounded-full text-xs font-semibold"
                        >
                          {active ? 'Đang kích hoạt' : 'Tạm ngưng'}
                        </Tag>
                      ),
                    },
                    {
                      title: 'Thao tác',
                      width: 112,
                      key: 'action',
                      align: 'right',
                      render: (_, record) => (
                        <Dropdown
                          trigger={['click']}
                          placement="bottomRight"
                          menu={{
                            items: [
                              {
                                key: 'add-room',
                                label: 'Thêm phòng thuộc hạng này',
                                disabled: profileLocked || !record.active,
                                icon: <PlusOutlined aria-hidden="true" />,
                              },
                              {
                                key: 'edit',
                                label: 'Chỉnh sửa',
                                disabled: profileLocked,
                                icon: <EditOutlined aria-hidden="true" />,
                              },
                              {
                                key: 'detail',
                                label: 'Chi tiết',
                                icon: <EyeOutlined aria-hidden="true" />,
                              },
                              {
                                key: 'amenities',
                                label: 'Tiện ích hạng phòng',
                                disabled: profileLocked,
                                icon: <AppstoreOutlined aria-hidden="true" />,
                              },
                            ],
                            onClick: ({ key }) => {
                              if (key === 'add-room')
                                navigate(`/hotels/${hotelId}/rooms/new?tab=room&roomTypeId=${record.id}`)
                              else if (key === 'edit') editType(record, 'info')
                              else if (key === 'detail') setDetailRoomTypeId(record.id)
                              else if (key === 'amenities') editType(record, 'amenities')
                            },
                          }}
                        >
                          <Button
                            type="text"
                            icon={<EllipsisOutlined className="text-lg" aria-hidden="true" />}
                            aria-label={`Thao tác hạng phòng ${record.name}`}
                            title="Thao tác hạng phòng"
                            className="!w-11 !h-11 !rounded-xl inline-flex items-center justify-center"
                          />
                        </Dropdown>
                      ),
                    },
                  ]}
                />
              </div>
            </>
          )}
        </div>
      )}

      {/* MODAL SỬA PHÒNG VẬT LÝ (HT21: UpdateRoomRequest) */}
      <Modal
        className="hotel-rooms-modal"
        title={
          <h2 className="rooms-modal-heading">
            Chỉnh sửa phòng {editingRoom?.roomNumber || ''}
          </h2>
        }
        width={680}
        centered
        destroyOnHidden
        footer={null}
        key={editingRoom?.id ?? 'no-room'}
        open={Boolean(editingRoom) && !profileLocked}
        onCancel={() => setEditingRoom(null)}
      >
        <div className="hotel-rooms-modal-scroll">
          <Tabs
            activeKey={editRoomTab}
            onChange={(key) => setEditRoomTab(key as 'info' | 'amenities')}
            items={[
              {
                key: 'info',
                label: 'Thông tin phòng vật lý',
                forceRender: true,
                children: (
                  <Form form={roomEditForm} layout="vertical" className="mt-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Form.Item
                        label="Số phòng"
                        htmlFor="edit-room-number"
                        name="roomNumber"
                        rules={[{ required: true, message: 'Vui lòng nhập số phòng' }]}
                      >
                        <Input id="edit-room-number" size="large" maxLength={50} />
                      </Form.Item>

                      <Form.Item label="Tầng" htmlFor="edit-room-floor" name="floor">
                        <Input id="edit-room-floor" size="large" placeholder="VD: 1, 2, 3..." />
                      </Form.Item>
                    </div>

                    <section className="mb-5 rounded-xl border border-[#dce7e3] bg-[#f7fbfa] p-4 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-xs text-[#12211d]">Vận hành:</strong>
                        <RoomOperationalStatusTag status={editingRoom?.operationalStatus} />
                      </div>
                      <p className="text-xs text-[#526760] m-0 tabular-nums">
                        Bắt đầu:{' '}
                        {editingRoom && dayjs(editingRoom.operationalFrom).format('DD/MM/YYYY HH:mm')}
                        {editingRoom?.operationalUntil
                          ? ` · Kết thúc: ${dayjs(editingRoom.operationalUntil).format('DD/MM/YYYY HH:mm')}`
                          : ' · Không giới hạn ngày kết thúc'}
                      </p>
                      {editingRoom?.operationalStatus && editingRoom.operationalStatus !== 'SCHEDULED' && (
                        <Button
                          danger={editingRoom.operationalStatus === 'OPERATING'}
                          loading={updateRoom.isPending}
                          className="!min-h-[44px] !px-4 !rounded-xl font-semibold"
                          onClick={() => {
                            const room = editingRoom
                            const active = room.operationalStatus === 'STOPPED'
                            modal.confirm({
                              title: active ? 'Đưa phòng vào sử dụng lại?' : 'Ngừng phục vụ phòng này?',
                              content: 'Thay đổi thời gian phục vụ; không thay đổi trạng thái sẵn sàng.',
                              okText: 'Xác nhận',
                              cancelText: 'Hủy',
                              okButtonProps: {
                                className: '!min-h-[44px] !rounded-xl font-semibold',
                              },
                              cancelButtonProps: {
                                className: '!min-h-[44px] !rounded-xl font-semibold',
                              },
                              onOk: async () => {
                                try {
                                  await updateRoom.mutateAsync({ roomId: room.id, payload: { active } })
                                  setEditingRoom(null)
                                  message.success('Đã cập nhật vận hành')
                                } catch (error) {
                                  message.error(
                                    error instanceof Error ? error.message : 'Không cập nhật được phòng',
                                  )
                                  throw error
                                }
                              },
                            })
                          }}
                        >
                          {editingRoom.operationalStatus === 'STOPPED'
                            ? 'Đưa vào sử dụng lại'
                            : 'Ngừng phục vụ'}
                        </Button>
                      )}
                    </section>

                    <Form.Item
                      label="Trạng thái phòng"
                      htmlFor="edit-room-status"
                      name="status"
                      help="Sẵn sàng đón khách hoặc chưa sẵn sàng; không thay đổi thời gian phục vụ."
                      className="!mb-0"
                    >
                      <Select
                        id="edit-room-status"
                        aria-label="Trạng thái phòng"
                        size="large"
                        options={roomReadinessOptions}
                      />
                    </Form.Item>
                  </Form>
                ),
              },
              {
                key: 'amenities',
                label: 'Tiện ích riêng của phòng',
                children: editingRoom && (
                  <div className="pt-2">
                    <p className="text-sm text-[#526760] mb-4">
                      Chỉ bổ sung cho phòng {editingRoom.roomNumber}. Tiện ích chung của hạng phòng được hiển thị để đối chiếu.
                    </p>
                    <HotelAmenitiesManager
                      hotelId={hotelId}
                      roomId={editingRoom.id}
                      roomNumber={editingRoom.roomNumber}
                      roomTypeId={editingRoom.roomTypeId}
                      roomTypeName={roomTypeById.get(editingRoom.roomTypeId)?.name}
                    />
                  </div>
                ),
              },
            ]}
          />
        </div>

        <div className="hotel-rooms-modal-footer">
          {editRoomTab === 'amenities' ? (
            <Button
              onClick={() => setEditingRoom(null)}
              className="!min-h-[44px] !px-4 !rounded-xl font-semibold"
            >
              Đóng
            </Button>
          ) : (
            <>
              <Button
                onClick={() => setEditingRoom(null)}
                disabled={isUpdatingRoom}
                className="!min-h-[44px] !px-4 !rounded-xl font-semibold"
              >
                Hủy
              </Button>
              <Button
                type="primary"
                loading={isUpdatingRoom}
                onClick={() => void handleSaveRoomEdit()}
                className="!min-h-[44px] !px-4 !bg-[#0b5f53] hover:!bg-[#08473e] !rounded-xl font-semibold"
              >
                Lưu thay đổi
              </Button>
            </>
          )}
        </div>
      </Modal>

      {selectedDetailId &&
        (detailRoomType ? (
          <RoomTypeDetailsModal
            hotelId={hotelId}
            roomType={detailRoomType}
            readOnly={profileLocked}
            onClose={closeDetails}
            onEdit={() => {
              closeDetails()
              editType(detailRoomType, 'info')
            }}
            onAmenities={() => {
              closeDetails()
              editType(detailRoomType, 'amenities')
            }}
            onViewRooms={() => viewRoomsForType(detailRoomType.id)}
          />
        ) : (
          <Modal
            className="hotel-rooms-modal"
            open
            centered
            title={<h2 className="rooms-modal-heading">Chi tiết hạng phòng</h2>}
            onCancel={closeDetails}
            footer={null}
          >
            <div className="hotel-rooms-modal-scroll">
              {roomTypesQuery.isPending ? (
                <PageLoading />
              ) : roomTypesQuery.isError ? (
                <ErrorState error={roomTypesQuery.error} onRetry={() => void roomTypesQuery.refetch()} />
              ) : (
                <EmptyState
                  title="Không tìm thấy hạng phòng"
                  description="Hạng phòng không tồn tại trong khách sạn này."
                />
              )}
            </div>
            <div className="hotel-rooms-modal-footer">
              <Button
                onClick={closeDetails}
                className="!min-h-[44px] !px-4 !rounded-xl font-semibold"
              >
                Đóng
              </Button>
            </div>
          </Modal>
        ))}

      {/* Modal chỉnh sửa loại phòng */}
      <EditRoomTypeModal
        initialTab={editTypeTab}
        open={Boolean(editingRoomType) && !profileLocked}
        roomType={editingRoomType}
        hotelId={hotelId}
        onClose={() => setEditingRoomType(null)}
      />
    </div>
  )
}

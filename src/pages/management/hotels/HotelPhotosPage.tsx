import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  FolderAddOutlined,
  PictureOutlined,
  PlusOutlined,
  StarFilled,
  StarOutlined,
  UploadOutlined,
} from '@ant-design/icons'
import {
  App,
  Button,
  Image,
  Input,
  Modal,
  Popconfirm,
  Select,
  Tooltip,
  Upload,
} from 'antd'
import type { UploadFile } from 'antd'
import {
  uploadHotelMedia,
  useHotelImagesQuery,
  useHotelWorkspace,
  useHotelAlbums,
} from '@/features/hotels'
import { ApiError } from '@/shared/api/api-error'
import { EmptyState } from '@/shared/ui/EmptyState'
import { ErrorState } from '@/shared/ui/ErrorState'
import { PageHeader } from '@/shared/ui/PageHeader'
import { PageLoading } from '@/shared/ui/PageLoading'

export interface AlbumItem {
  id: string
  name: string
  description?: string
  isSystem?: boolean
}

const MAX_PHOTO_BYTES = 10 * 1024 * 1024
const ALLOWED_PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export function HotelPhotosPage() {
  const { hotel, hotelId } = useHotelWorkspace()
  const { message } = App.useApp()
  const albums = useHotelAlbums(hotelId)
  const activeWrite = useRef(false)
  const uploadedIds = useRef(new Map<string, string>())
  const imagesQuery = useHotelImagesQuery(hotelId)
  const [fileList, setFileList] = useState<UploadFile[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const [isUpdatingGallery, setIsUpdatingGallery] = useState(false)
  const [previewModalOpen, setPreviewModalOpen] = useState(false)
  const [failedPreviewThumbs, setFailedPreviewThumbs] = useState<Record<string, boolean>>({})

  const [activeAlbumId, setActiveAlbumId] = useState('all')
  const [selectedUploadTarget, setUploadTarget] = useState('ungrouped')
  const [editingAlbumId, setEditingAlbumId] = useState<string | null>(null)
  const [albumDescription, setAlbumDescription] = useState('')

  // Create album modal
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [newAlbumName, setNewAlbumName] = useState('')
  const [albumNameError, setAlbumNameError] = useState<string | null>(null)

  const existingImages = useMemo(() => imagesQuery.data ?? [], [imagesQuery.data])
  const hasExplicitCover = useMemo(
    () => existingImages.some((image) => image.cover),
    [existingImages],
  )
  const coverImage =
    existingImages.find((img) => img.cover) || (existingImages.length > 0 ? existingImages[0] : null)
  const displayCoverUrl = coverImage?.url || hotel?.coverImageUrl

  const writesDisabled =
    !imagesQuery.canWrite ||
    !albums.query.isSuccess ||
    isUploading ||
    isUpdatingGallery ||
    albums.mutation.isPending

  // All combined albums
  const allAlbums: AlbumItem[] = useMemo(
    () => [
      ...(albums.query.data ?? []).map((album) => ({
        ...album,
        description: album.description ?? undefined,
      })),
      {
        id: 'ungrouped',
        name: 'Chưa phân loại',
        description: 'Ảnh chưa được gán vào album',
        isSystem: true,
      },
    ],
    [albums.query.data],
  )

  const albumSelectOptions = useMemo(
    () => allAlbums.map((album) => ({ value: album.id, label: album.name })),
    [allAlbums],
  )

  const effectiveAlbumId =
    activeAlbumId === 'all' || allAlbums.some((album) => album.id === activeAlbumId)
      ? activeAlbumId
      : 'all'
  const uploadTarget = allAlbums.some((album) => album.id === selectedUploadTarget)
    ? selectedUploadTarget
    : 'ungrouped'
  const uploadTargetName =
    allAlbums.find((album) => album.id === uploadTarget)?.name ?? 'Chưa phân loại'

  // Object URLs for pending upload previews (cleaned up automatically)
  const queuedPreviewUrls = useMemo(() => {
    const map = new Map<string, string>()
    fileList.forEach((file) => {
      if (file.originFileObj) {
        map.set(file.uid, URL.createObjectURL(file.originFileObj))
      }
    })
    return map
  }, [fileList])

  useEffect(() => {
    return () => {
      queuedPreviewUrls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [queuedPreviewUrls])

  // Count photos per album
  const albumCounts = useMemo(() => {
    const counts: Record<string, number> = { all: existingImages.length }
    allAlbums.forEach((a) => {
      counts[a.id] = 0
    })
    existingImages.forEach((img) => {
      const aId = img.albumId ?? 'ungrouped'
      counts[aId] = (counts[aId] || 0) + 1
    })
    return counts
  }, [existingImages, allAlbums])

  // Filtered images for display
  const displayedImages = useMemo(() => {
    const mapped = existingImages.map((img, idx) => ({
      ...img,
      albumId: img.albumId ?? 'ungrouped',
      originalIndex: idx,
    }))
    if (effectiveAlbumId === 'all') return mapped
    return mapped.filter((img) => img.albumId === effectiveAlbumId)
  }, [existingImages, effectiveAlbumId])

  // Preview groups for guest view: only non-empty albums
  const previewGroups = useMemo(() => {
    return allAlbums
      .map((album) => {
        const items = existingImages
          .map((img, idx) => ({
            ...img,
            albumId: img.albumId ?? 'ungrouped',
            originalIndex: idx,
          }))
          .filter((img) => img.albumId === album.id)
        return { album, items }
      })
      .filter((group) => group.items.length > 0)
  }, [allAlbums, existingImages])

  const activeAlbum = allAlbums.find((a) => a.id === effectiveAlbumId)

  if (!hotel) return null

  // Mutator runner
  const runWrite = async (upload: boolean, operation: () => Promise<unknown>, success: string) => {
    if (activeWrite.current || writesDisabled) return
    activeWrite.current = true
    if (upload) setIsUploading(true)
    else setIsUpdatingGallery(true)
    try {
      await operation()
      message.success(success)
      if (upload) {
        uploadedIds.current.clear()
        setFileList([])
      }
    } catch (error) {
      message.error(
        error instanceof ApiError && error.status === 409
          ? 'Dữ liệu ảnh hoặc phiên bản đã thay đổi. Đã yêu cầu tải lại; hãy kiểm tra thư viện rồi thử lại thao tác.'
          : error instanceof Error
            ? error.message
            : 'Không thể lưu thư viện ảnh.',
      )
    } finally {
      activeWrite.current = false
      setIsUploading(false)
      setIsUpdatingGallery(false)
    }
  }

  // Handle uploading photos to the target album
  const handleUpload = () => {
    return runWrite(
      true,
      async () => {
        await imagesQuery.saveGallery(async (current) => {
          for (const item of fileList) {
            const uploadKey = `${hotelId}:${item.uid}`
            if (!uploadedIds.current.has(uploadKey)) {
              if (!item.originFileObj)
                throw new Error(`Không đọc được tệp ${item.name}. Vui lòng chọn lại.`)
              const uploaded = await uploadHotelMedia({ file: item.originFileObj, hotelId })
              uploadedIds.current.set(uploadKey, uploaded.id)
            }
          }
          const newIds = fileList
            .map((item) => uploadedIds.current.get(`${hotelId}:${item.uid}`)!)
            .filter((id) => !current.some((image) => image.mediaId === id))
          return [
            ...current,
            ...newIds.map((mediaId, index) => ({
              mediaId,
              albumId: uploadTarget === 'ungrouped' ? null : uploadTarget,
              sortOrder: 0,
              cover: !current.some((image) => image.cover) && index === 0,
            })),
          ].map((image, sortOrder) => ({ ...image, sortOrder }))
        })
      },
      `Đã tải lên và lưu ${fileList.length} hình ảnh vào album "${uploadTargetName}"!`,
    )
  }

  const handleSetCover = (targetMediaId: string) =>
    runWrite(
      false,
      () =>
        imagesQuery.saveGallery((current) => {
          if (!current.some((image) => image.mediaId === targetMediaId))
            throw new Error('Ảnh đã bị thay đổi. Vui lòng kiểm tra thư viện vừa tải lại.')
          return current.map((image) => ({ ...image, cover: image.mediaId === targetMediaId }))
        }),
      'Đã cập nhật ảnh bìa đại diện của khách sạn!',
    )

  const handleDeleteImage = (targetMediaId: string) =>
    runWrite(
      false,
      () =>
        imagesQuery.saveGallery((current) => {
          const remaining = current.filter((image) => image.mediaId !== targetMediaId)
          const hasCover = remaining.some((image) => image.cover)
          return remaining.map((image, sortOrder) => ({
            ...image,
            sortOrder,
            cover: image.cover || (!hasCover && sortOrder === 0),
          }))
        }),
      'Đã gỡ ảnh khỏi thư viện!',
    )

  const handleMoveOrder = (indexInExisting: number, direction: 'left' | 'right') => {
    const mediaId = existingImages[indexInExisting]?.mediaId
    return runWrite(
      false,
      () =>
        imagesQuery.saveGallery((current) => {
          const from = current.findIndex((image) => image.mediaId === mediaId)
          const to = direction === 'left' ? from - 1 : from + 1
          if (from < 0 || to < 0 || to >= current.length)
            throw new Error('Thứ tự ảnh đã thay đổi. Vui lòng kiểm tra thư viện vừa tải lại.')
          const reordered = [...current]
          const previous = reordered[from]
          reordered[from] = reordered[to]
          reordered[to] = previous
          return reordered.map((image, sortOrder) => ({ ...image, sortOrder }))
        }),
      'Đã thay đổi thứ tự ảnh!',
    )
  }

  const handleReassignPhotoAlbum = (mediaId: string, albumId: string) => {
    const targetAlbum = allAlbums.find((album) => album.id === albumId)
    if (!targetAlbum) return
    return runWrite(
      false,
      () =>
        imagesQuery.saveGallery((current) => {
          if (!current.some((image) => image.mediaId === mediaId))
            throw new Error('Ảnh đã bị thay đổi. Vui lòng tải lại.')
          return current.map((image) =>
            image.mediaId === mediaId
              ? { ...image, albumId: albumId === 'ungrouped' ? null : albumId }
              : image,
          )
        }),
      `Đã chuyển ảnh vào "${targetAlbum.name}".`,
    )
  }

  const resetAlbumModal = () => {
    setCreateModalOpen(false)
    setEditingAlbumId(null)
    setNewAlbumName('')
    setAlbumDescription('')
    setAlbumNameError(null)
  }

  const handleCreateAlbum = () => {
    const name = newAlbumName.trim()
    if (!name || name.length > 100) {
      setAlbumNameError('Nhập tên album từ 1 đến 100 ký tự.')
      return
    }
    return runWrite(
      false,
      async () => {
        const result = await albums.mutation.mutateAsync(
          editingAlbumId
            ? { kind: 'update', albumId: editingAlbumId, name, description: albumDescription }
            : { kind: 'create', name, description: albumDescription },
        )
        if ('id' in result) {
          setActiveAlbumId(result.id)
          setUploadTarget(result.id)
        }
        resetAlbumModal()
      },
      editingAlbumId ? 'Đã cập nhật album.' : 'Đã tạo album.',
    )
  }

  const handleDeleteCustomAlbum = (albumId: string) =>
    runWrite(
      false,
      async () => {
        await albums.mutation.mutateAsync({ kind: 'delete', albumId })
        setActiveAlbumId('all')
        setUploadTarget('ungrouped')
      },
      'Đã xóa album. Ảnh được giữ lại trong nhóm Chưa phân loại.',
    )

  const handleMoveAlbum = (direction: -1 | 1) => {
    const ids = (albums.query.data ?? []).map((album) => album.id)
    const from = ids.indexOf(effectiveAlbumId)
    const to = from + direction
    if (from < 0 || to < 0 || to >= ids.length) return
    ;[ids[from], ids[to]] = [ids[to], ids[from]]
    return runWrite(
      false,
      () => albums.mutation.mutateAsync({ kind: 'order', albumIds: ids }),
      'Đã lưu thứ tự album.',
    )
  }

  const scrollToUpload = () => {
    const el = document.getElementById('upload-card-section')
    if (el) {
      el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
    }
  }

  return (
    <div className="hotel-photos-page w-full max-w-6xl mx-auto space-y-5">
      <PageHeader
        title="Hình ảnh & Album"
        description="Quản lý ảnh bìa đại diện, sắp xếp thứ tự và phân loại hình ảnh theo từng album."
        extra={
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              icon={<EyeOutlined aria-hidden="true" />}
              onClick={() => setPreviewModalOpen(true)}
              className="!min-h-[44px] !px-4 !rounded-xl !border-[#bfd3cd] !text-[#12211d] hover:!border-[#0b5f53] hover:!text-[#0b5f53] font-semibold"
            >
              Xem trước giao diện khách
            </Button>
            <Button
              type="primary"
              icon={<UploadOutlined aria-hidden="true" />}
              onClick={scrollToUpload}
              className="!min-h-[44px] !px-4 !bg-[#0b5f53] hover:!bg-[#08473e] !border-[#0b5f53] !rounded-xl font-semibold"
            >
              Tải ảnh lên
            </Button>
          </div>
        }
      />

      {albums.query.isPending && <PageLoading />}
      {albums.query.isError && (
        <ErrorState error={albums.query.error} onRetry={() => void albums.query.refetch()} />
      )}

      {/* THANH TỔNG QUAN ẢNH BÌA */}
      <section className="rounded-2xl border border-[#dce7e3] bg-white px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-24 h-16 rounded-xl overflow-hidden bg-[#eef8f5] border border-[#dce7e3] shrink-0">
            {displayCoverUrl ? (
              <Image
                src={displayCoverUrl}
                alt={`Ảnh bìa ${hotel.name}`}
                className="w-full h-full object-cover"
                rootClassName="w-full h-full"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-xs text-[#526760]">
                <PictureOutlined className="text-base mb-0.5 text-[#0b5f53]" aria-hidden="true" />
                <span>Chưa có bìa</span>
              </div>
            )}
          </div>
          <div className="min-w-0">
            <h2 className="photos-section-title">Ảnh bìa đại diện</h2>
            <p className="text-xs text-[#526760] mt-1 mb-0 leading-relaxed">
              Hiển thị đầu tiên trong kết quả tìm kiếm. Bấm &ldquo;Đặt bìa&rdquo; trên ảnh bên dưới để thay đổi.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs text-[#526760] tabular-nums shrink-0 sm:pl-4 sm:border-l sm:border-[#dce7e3]">
          <span>
            <strong className="text-[#12211d] font-semibold">{existingImages.length}</strong> ảnh
          </span>
          <span aria-hidden="true" className="text-[#bfd3cd]">·</span>
          <span>
            <strong className="text-[#12211d] font-semibold">{previewGroups.length}</strong> / {allAlbums.length} album có ảnh
          </span>
        </div>
      </section>

      {/* KHÔNG GIAN QUẢN LÝ ALBUM & LƯỚI ẢNH */}
      <section className="rounded-2xl border border-[#dce7e3] bg-white overflow-hidden shadow-2xs">
        {/* Thanh lọc Album */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#edf2f0] bg-[#f7fbfa]">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc ảnh theo album">
            <button
              type="button"
              aria-pressed={effectiveAlbumId === 'all'}
              onClick={() => setActiveAlbumId('all')}
              className={`photos-album-pill ${effectiveAlbumId === 'all' ? 'is-active' : ''}`}
            >
              <span>Tất cả</span>
              <span
                className={`text-xs px-2 py-0.5 rounded-full tabular-nums ${
                  effectiveAlbumId === 'all' ? 'bg-white/20 text-white' : 'bg-[#eef3f1] text-[#344a44]'
                }`}
              >
                {albumCounts.all ?? 0}
              </span>
            </button>

            {allAlbums.map((album) => {
              const isActive = effectiveAlbumId === album.id
              const count = albumCounts[album.id] ?? 0
              return (
                <button
                  key={album.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    setActiveAlbumId(album.id)
                    setUploadTarget(album.id)
                  }}
                  className={`photos-album-pill ${isActive ? 'is-active' : ''}`}
                >
                  <span>{album.name}</span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full tabular-nums ${
                      isActive ? 'bg-white/20 text-white' : 'bg-[#eef3f1] text-[#344a44]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              )
            })}

            <button
              type="button"
              onClick={() => {
                setEditingAlbumId(null)
                setAlbumDescription('')
                setNewAlbumName('')
                setAlbumNameError(null)
                setCreateModalOpen(true)
              }}
              className="photos-create-album-btn"
            >
              <PlusOutlined className="text-xs" aria-hidden="true" />
              <span>Tạo album mới</span>
            </button>
          </div>
        </div>

        {/* Header Album đang chọn */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#edf2f0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-2.5 flex-wrap min-w-0">
            <h3 className="photos-album-title">
              {effectiveAlbumId === 'all' ? 'Tất cả hình ảnh' : activeAlbum?.name}
            </h3>
            <span className="inline-flex items-center rounded-full bg-[#eef3f1] px-2.5 py-0.5 text-xs font-semibold text-[#344a44] tabular-nums">
              {displayedImages.length} ảnh
            </span>
            {activeAlbum?.isSystem && (
              <span className="text-xs text-[#526760] bg-[#f7fbfa] border border-[#dce7e3] px-2.5 py-0.5 rounded-full font-medium">
                Mặc định
              </span>
            )}
            {activeAlbum?.description && (
              <span className="text-xs text-[#526760] hidden md:inline-block border-l border-[#dce7e3] pl-2.5 ml-1">
                {activeAlbum.description}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {activeAlbum && !activeAlbum.isSystem && (
              <>
                <Button
                  icon={<EditOutlined aria-hidden="true" />}
                  disabled={writesDisabled}
                  onClick={() => {
                    setEditingAlbumId(activeAlbum.id)
                    setNewAlbumName(activeAlbum.name)
                    setAlbumDescription(activeAlbum.description ?? '')
                    setAlbumNameError(null)
                    setCreateModalOpen(true)
                  }}
                  className="!min-h-[44px] !px-3.5 !rounded-xl text-xs font-semibold"
                >
                  Sửa album
                </Button>
                <Tooltip title="Đưa album lên trước">
                  <Button
                    icon={<ArrowLeftOutlined aria-hidden="true" />}
                    aria-label="Album lên trước"
                    disabled={writesDisabled || albums.query.data?.[0]?.id === effectiveAlbumId}
                    onClick={() => void handleMoveAlbum(-1)}
                    className="!w-11 !h-11 !rounded-xl inline-flex items-center justify-center"
                  />
                </Tooltip>
                <Tooltip title="Đưa album xuống sau">
                  <Button
                    icon={<ArrowRightOutlined aria-hidden="true" />}
                    aria-label="Album xuống sau"
                    disabled={writesDisabled || albums.query.data?.at(-1)?.id === effectiveAlbumId}
                    onClick={() => void handleMoveAlbum(1)}
                    className="!w-11 !h-11 !rounded-xl inline-flex items-center justify-center"
                  />
                </Tooltip>
                <Popconfirm
                  title={`Xóa album "${activeAlbum.name}"?`}
                  description="Ảnh được giữ lại và chuyển về nhóm Chưa phân loại."
                  okText="Xóa album"
                  cancelText="Hủy"
                  okButtonProps={{ danger: true, className: '!min-h-[44px] !rounded-xl font-semibold' }}
                  cancelButtonProps={{ className: '!min-h-[44px] !rounded-xl font-semibold' }}
                  onConfirm={() => handleDeleteCustomAlbum(activeAlbum.id)}
                >
                  <Button
                    disabled={writesDisabled}
                    danger
                    icon={<DeleteOutlined aria-hidden="true" />}
                    className="!min-h-[44px] !px-3.5 !rounded-xl text-xs font-semibold"
                  >
                    Xóa
                  </Button>
                </Popconfirm>
              </>
            )}

            {effectiveAlbumId !== 'all' && (
              <Button
                type="primary"
                icon={<PlusOutlined aria-hidden="true" />}
                onClick={() => {
                  setUploadTarget(effectiveAlbumId)
                  scrollToUpload()
                }}
                className="!min-h-[44px] !px-4 !bg-[#0b5f53] hover:!bg-[#08473e] !border-[#0b5f53] !rounded-xl text-xs font-semibold"
              >
                Thêm ảnh vào album này
              </Button>
            )}
          </div>
        </div>

        {/* Lưới ảnh trong Album */}
        <div className="p-4 sm:p-5">
          {imagesQuery.isPending ? (
            <PageLoading />
          ) : imagesQuery.isError ? (
            <ErrorState error={imagesQuery.error} onRetry={() => void imagesQuery.refetch()} />
          ) : displayedImages.length === 0 ? (
            <div className="py-10 text-center bg-[#f7fbfa] rounded-xl border border-dashed border-[#dce7e3]">
              <EmptyState
                title={`Chưa có ảnh nào trong album ${activeAlbum?.name || ''}`}
                description="Chọn album đích trên ảnh có sẵn ở mục Tất cả hoặc tải ảnh mới vào album này bên dưới."
              />
            </div>
          ) : (
            <Image.PreviewGroup>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {displayedImages.map((img) => {
                  const isCover = img.cover || (img.originalIndex === 0 && !hasExplicitCover)

                  return (
                    <div
                      key={img.mediaId}
                      className={`rounded-2xl border overflow-hidden bg-white transition-shadow hover:shadow-md flex flex-col ${
                        isCover ? 'border-[#0b5f53] ring-1 ring-[#0b5f53]/30' : 'border-[#dce7e3]'
                      }`}
                    >
                      <div className="relative h-44 bg-[#f7fbfa] overflow-hidden">
                        {img.url ? (
                          <Image
                            src={img.url}
                            alt={`Ảnh khách sạn ${img.originalIndex + 1}`}
                            loading="lazy"
                            className="w-full h-44 object-cover"
                            rootClassName="w-full h-full"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-xs text-[#526760] bg-[#eef8f5]">
                            <PictureOutlined className="text-2xl mb-1 text-[#0b5f53]" aria-hidden="true" />
                            <span>Ảnh #{img.originalIndex + 1}</span>
                          </div>
                        )}

                        <div className="absolute top-2.5 left-2.5 flex gap-1.5 z-10 pointer-events-none">
                          <span className="px-2 py-0.5 rounded-md bg-[#12211d]/75 text-white text-xs font-medium tabular-nums backdrop-blur-xs">
                            #{img.originalIndex + 1}
                          </span>
                          {isCover && (
                            <span className="px-2 py-0.5 rounded-md bg-[#0b5f53] text-white text-xs font-semibold flex items-center gap-1 shadow-xs">
                              <StarFilled className="text-xs" aria-hidden="true" /> Bìa
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="p-3 bg-white flex flex-col gap-2.5 border-t border-[#edf2f0] mt-auto">
                        <Select
                          size="large"
                          value={img.albumId}
                          aria-label={`Chuyển ảnh ${img.originalIndex + 1} đến album`}
                          disabled={writesDisabled}
                          onChange={(newVal) => handleReassignPhotoAlbum(img.mediaId, newVal)}
                          className="w-full"
                          options={albumSelectOptions}
                        />

                        <div className="flex items-center justify-between gap-1 pt-2 border-t border-[#edf2f0]">
                          <div className="flex items-center gap-1">
                            <Tooltip title="Chuyển về trước">
                              <Button
                                type="text"
                                aria-label={`Chuyển ảnh ${img.originalIndex + 1} về trước`}
                                icon={<ArrowLeftOutlined aria-hidden="true" />}
                                disabled={img.originalIndex === 0 || writesDisabled}
                                onClick={() => handleMoveOrder(img.originalIndex, 'left')}
                                className="!w-11 !h-11 !min-w-[44px] !rounded-xl !flex !items-center !justify-center !p-0"
                              />
                            </Tooltip>
                            <Tooltip title="Chuyển về sau">
                              <Button
                                type="text"
                                aria-label={`Chuyển ảnh ${img.originalIndex + 1} về sau`}
                                icon={<ArrowRightOutlined aria-hidden="true" />}
                                disabled={
                                  img.originalIndex === existingImages.length - 1 || writesDisabled
                                }
                                onClick={() => handleMoveOrder(img.originalIndex, 'right')}
                                className="!w-11 !h-11 !min-w-[44px] !rounded-xl !flex !items-center !justify-center !p-0"
                              />
                            </Tooltip>
                          </div>

                          <div className="flex items-center gap-1">
                            {isCover ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0b5f53] px-2.5 min-h-[44px]">
                                <StarFilled className="text-xs" aria-hidden="true" /> Ảnh bìa
                              </span>
                            ) : (
                              <Tooltip title="Đặt làm ảnh bìa">
                                <Button
                                  icon={<StarOutlined aria-hidden="true" />}
                                  disabled={writesDisabled}
                                  onClick={() => handleSetCover(img.mediaId)}
                                  className="text-xs !min-h-[44px] !px-3 !rounded-xl font-semibold"
                                >
                                  Đặt bìa
                                </Button>
                              </Tooltip>
                            )}
                            <Popconfirm
                              title="Gỡ ảnh này khỏi khách sạn?"
                              okText="Gỡ"
                              cancelText="Hủy"
                              okButtonProps={{
                                danger: true,
                                className: '!min-h-[44px] !rounded-xl font-semibold',
                              }}
                              cancelButtonProps={{
                                className: '!min-h-[44px] !rounded-xl font-semibold',
                              }}
                              onConfirm={() => handleDeleteImage(img.mediaId)}
                            >
                              <Button
                                type="text"
                                danger
                                aria-label={`Gỡ ảnh ${img.originalIndex + 1}`}
                                icon={<DeleteOutlined aria-hidden="true" />}
                                disabled={writesDisabled}
                                className="!w-11 !h-11 !min-w-[44px] !rounded-xl !flex !items-center !justify-center !p-0"
                              />
                            </Popconfirm>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </Image.PreviewGroup>
          )}
        </div>
      </section>

      {/* TẢI LÊN ẢNH MỚI */}
      <section
        id="upload-card-section"
        className="bg-white p-5 rounded-2xl border border-[#dce7e3] shadow-2xs"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="photos-section-title">Tải lên ảnh mới</h2>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 shrink-0">
            <label
              htmlFor="upload-target-album"
              className="text-xs font-medium text-[#344a44] whitespace-nowrap"
            >
              Tải vào album
            </label>
            <Select
              id="upload-target-album"
              aria-label="Tải vào album"
              size="large"
              value={uploadTarget}
              onChange={setUploadTarget}
              className="w-full sm:w-52"
              options={albumSelectOptions}
            />
          </div>
        </div>

        <div className="custom-dropzone-uploader">
          <Upload.Dragger
            disabled={writesDisabled}
            fileList={fileList}
            onChange={({ fileList: nextList }) =>
              setFileList(
                nextList.filter(
                  (file) =>
                    !file.originFileObj ||
                    (ALLOWED_PHOTO_TYPES.has(file.originFileObj.type) &&
                      file.originFileObj.size <= MAX_PHOTO_BYTES),
                ),
              )
            }
            beforeUpload={(file) => {
              if (!ALLOWED_PHOTO_TYPES.has(file.type)) {
                message.error(`Tệp "${file.name}" không đúng định dạng JPG, PNG hoặc WebP.`)
                return Upload.LIST_IGNORE
              }
              if (file.size > MAX_PHOTO_BYTES) {
                message.error(`Tệp "${file.name}" vượt quá giới hạn 10MB.`)
                return Upload.LIST_IGNORE
              }
              return false
            }}
            multiple
            accept="image/jpeg,image/png,image/webp"
            showUploadList={false}
          >
            <div className="py-7 px-4 flex flex-col items-center justify-center gap-1.5 cursor-pointer">
              <UploadOutlined className="text-2xl text-[#0b5f53] mb-1" aria-hidden="true" />
              <strong className="text-sm font-semibold text-[#12211d]">
                Kéo ảnh vào đây hoặc bấm để chọn
              </strong>
              <span className="text-xs text-[#526760]">
                Hỗ trợ nhiều ảnh cùng lúc · JPG, PNG, WEBP · tối đa 10MB mỗi ảnh
              </span>
            </div>
          </Upload.Dragger>
        </div>

        {fileList.length > 0 && (
          <div className="mt-4 pt-4 border-t border-[#edf2f0]">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-[#344a44]">
                  Ảnh chờ tải lên
                </span>
                <span className="text-xs text-[#526760] tabular-nums">({fileList.length} ảnh)</span>
              </div>
              <Button
                type="text"
                danger
                onClick={() => setFileList([])}
                disabled={writesDisabled}
                className="!min-h-[44px] !px-3.5 !rounded-xl font-semibold"
              >
                Xóa tất cả
              </Button>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {fileList.map((file) => {
                const previewUrl = queuedPreviewUrls.get(file.uid) ?? ''
                const sizeMb = file.size ? (file.size / (1024 * 1024)).toFixed(2) + ' MB' : ''

                return (
                  <div
                    key={file.uid}
                    className="flex items-center justify-between gap-3 p-2.5 bg-[#f7fbfa] rounded-xl border border-[#dce7e3]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {previewUrl && (
                        <img
                          src={previewUrl}
                          alt={file.name}
                          className="w-12 h-10 object-cover rounded-lg shrink-0 bg-[#eef3f1]"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#12211d] truncate m-0">{file.name}</p>
                        <span className="text-xs text-[#526760] tabular-nums">{sizeMb}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs text-[#0b5f53] bg-[#eef8f5] border border-[#cfe5dd] px-2.5 py-0.5 rounded-full font-medium">
                        {uploadTargetName}
                      </span>
                      <Button
                        type="text"
                        danger
                        aria-label={`Gỡ ${file.name} khỏi danh sách chờ`}
                        icon={<DeleteOutlined aria-hidden="true" />}
                        disabled={writesDisabled}
                        onClick={() => setFileList((prev) => prev.filter((f) => f.uid !== file.uid))}
                        className="!w-11 !h-11 !rounded-xl inline-flex items-center justify-center"
                      />
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="mt-4 pt-3 border-t border-[#edf2f0] flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-xs text-[#526760]">
                Sẵn sàng tải <strong className="text-[#12211d]">{fileList.length}</strong> ảnh vào album{' '}
                <strong className="text-[#0b5f53]">&ldquo;{uploadTargetName}&rdquo;</strong>
              </div>

              <Button
                type="primary"
                icon={<UploadOutlined aria-hidden="true" />}
                loading={isUploading}
                disabled={writesDisabled}
                onClick={handleUpload}
                className="!min-h-[44px] !px-4 !bg-[#0b5f53] hover:!bg-[#08473e] !border-[#0b5f53] !rounded-xl font-semibold"
              >
                Xác nhận tải lên ({fileList.length} ảnh)
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* MODAL XEM TRƯỚC GIAO DIỆN KHÁCH */}
      <Modal
        className="hotel-rooms-modal"
        open={previewModalOpen}
        onCancel={() => setPreviewModalOpen(false)}
        footer={null}
        destroyOnHidden
        width={960}
        centered
        title={<h2 className="rooms-modal-heading">Xem trước giao diện khách</h2>}
      >
        <div className="hotel-rooms-modal-scroll">
          <p className="text-xs text-[#526760] mt-0 mb-4">
            Ảnh được nhóm theo album. Album rỗng sẽ không hiển thị với khách đặt phòng.
          </p>

          {previewGroups.length === 0 ? (
            <div className="p-8 text-center bg-[#f7fbfa] rounded-xl border border-dashed border-[#dce7e3]">
              <p className="text-sm font-semibold text-[#12211d] mb-1">Chưa có ảnh nào để hiển thị</p>
              <p className="text-xs text-[#526760] m-0">Tải ảnh lên album để xem trước giao diện khách.</p>
            </div>
          ) : (
            <>
              <div className="preview-strip" role="navigation" aria-label="Danh sách album xem trước">
                {previewGroups.map((group) => {
                  const thumbUrl = group.items[0]?.url
                  const showThumb = Boolean(thumbUrl) && !failedPreviewThumbs[group.album.id]

                  return (
                    <button
                      key={group.album.id}
                      type="button"
                      className="strip-item"
                      onClick={() => {
                        const el = document.getElementById(`sec-${group.album.id}`)
                        if (el) {
                          el.scrollIntoView({
                            behavior: prefersReducedMotion() ? 'auto' : 'smooth',
                            block: 'start',
                          })
                        }
                      }}
                      title={`Cuộn tới album ${group.album.name}`}
                    >
                      {showThumb && thumbUrl ? (
                        <img
                          src={thumbUrl}
                          alt={group.album.name}
                          loading="lazy"
                          onError={() =>
                            setFailedPreviewThumbs((prev) => ({ ...prev, [group.album.id]: true }))
                          }
                        />
                      ) : (
                        <div
                          className="w-full h-[76px] rounded-[8px] bg-[#eef8f5] text-[#0b5f53] flex items-center justify-center"
                          aria-hidden="true"
                        >
                          <PictureOutlined className="text-lg" />
                        </div>
                      )}
                      <span className="strip-name">{group.album.name}</span>
                      <span className="strip-count">{group.items.length} ảnh</span>
                    </button>
                  )
                })}
              </div>

              <div className="preview-sections">
                {previewGroups.map((group) => {
                  const { album, items } = group

                  return (
                    <section key={album.id} id={`sec-${album.id}`} className="preview-sec">
                      <div className="preview-info">
                        <h4>{album.name}</h4>
                        {album.description && <p>{album.description}</p>}
                        <span className="pill-count">{items.length} ảnh</span>
                      </div>

                      <div className="preview-media">
                        <Image.PreviewGroup>
                          {items.length === 1 && (
                            <div className="mosaic one">
                              <div className="cell">
                                <Image
                                  src={items[0].url}
                                  alt={album.name}
                                  loading="lazy"
                                  rootClassName="w-full h-full"
                                />
                              </div>
                            </div>
                          )}

                          {items.length === 2 && (
                            <div className="mosaic two">
                              {items.map((item, idx) => (
                                <div key={item.mediaId} className="cell">
                                  <Image
                                    src={item.url}
                                    alt={`${album.name} ${idx + 1}`}
                                    loading="lazy"
                                    rootClassName="w-full h-full"
                                  />
                                </div>
                              ))}
                            </div>
                          )}

                          {items.length === 3 && (
                            <div className="mosaic">
                              <div className="cell big">
                                <Image
                                  src={items[0].url}
                                  alt={`${album.name} 1`}
                                  loading="lazy"
                                  rootClassName="w-full h-full"
                                />
                              </div>
                              <div className="cell">
                                <Image
                                  src={items[1].url}
                                  alt={`${album.name} 2`}
                                  loading="lazy"
                                  rootClassName="w-full h-full"
                                />
                              </div>
                              <div className="cell">
                                <Image
                                  src={items[2].url}
                                  alt={`${album.name} 3`}
                                  loading="lazy"
                                  rootClassName="w-full h-full"
                                />
                              </div>
                            </div>
                          )}

                          {items.length === 4 && (
                            <div className="mosaic four">
                              {items.map((item, idx) => (
                                <div key={item.mediaId} className="cell">
                                  <Image
                                    src={item.url}
                                    alt={`${album.name} ${idx + 1}`}
                                    loading="lazy"
                                    rootClassName="w-full h-full"
                                  />
                                </div>
                              ))}
                            </div>
                          )}

                          {items.length >= 5 && (
                            <>
                              <div className="mosaic">
                                <div className="cell big">
                                  <Image
                                    src={items[0].url}
                                    alt={`${album.name} 1`}
                                    loading="lazy"
                                    rootClassName="w-full h-full"
                                  />
                                </div>
                                <div className="cell">
                                  <Image
                                    src={items[1].url}
                                    alt={`${album.name} 2`}
                                    loading="lazy"
                                    rootClassName="w-full h-full"
                                  />
                                </div>
                                <div className="cell">
                                  <Image
                                    src={items[2].url}
                                    alt={`${album.name} 3`}
                                    loading="lazy"
                                    rootClassName="w-full h-full"
                                  />
                                </div>
                              </div>

                              <div className="mosaic-more">
                                {items.slice(3).map((item, idx) => (
                                  <div key={item.mediaId} className="cell">
                                    <Image
                                      src={item.url}
                                      alt={`${album.name} ${idx + 4}`}
                                      loading="lazy"
                                      rootClassName="w-full h-full"
                                    />
                                  </div>
                                ))}
                              </div>
                            </>
                          )}
                        </Image.PreviewGroup>
                      </div>
                    </section>
                  )
                })}
              </div>
            </>
          )}
        </div>

        <div className="hotel-rooms-modal-footer">
          <Button
            onClick={() => setPreviewModalOpen(false)}
            className="!min-h-[44px] !px-4 !rounded-xl font-semibold"
          >
            Đóng
          </Button>
        </div>
      </Modal>

      {/* MODAL TẠO / SỬA ALBUM */}
      <Modal
        className="hotel-rooms-modal"
        title={
          <div className="flex items-center gap-2">
            <FolderAddOutlined className="text-[#0b5f53]" aria-hidden="true" />
            <h2 className="rooms-modal-heading">
              {editingAlbumId ? 'Sửa album ảnh' : 'Tạo album ảnh mới'}
            </h2>
          </div>
        }
        open={createModalOpen}
        onCancel={resetAlbumModal}
        footer={null}
        destroyOnHidden
        width={520}
        centered
      >
        <div className="hotel-rooms-modal-scroll space-y-4">
          <p className="text-xs text-[#526760] leading-relaxed m-0">
            Nhập tên album chuyên biệt (ví dụ: <em>Hồ bơi vô cực, Quầy bar tầng thượng, Spa &amp; Massage</em>).
          </p>
          <div>
            <label htmlFor="album-name-input" className="block text-xs font-semibold text-[#12211d] mb-1.5">
              Tên album <span className="text-[#9b2c22]">*</span>
            </label>
            <Input
              id="album-name-input"
              size="large"
              placeholder="Ví dụ: Hồ bơi vô cực, Nhà hàng Skyview..."
              value={newAlbumName}
              maxLength={100}
              onChange={(e) => {
                setNewAlbumName(e.target.value)
                if (albumNameError) setAlbumNameError(null)
              }}
              onPressEnter={handleCreateAlbum}
              status={albumNameError ? 'error' : ''}
              aria-invalid={Boolean(albumNameError)}
              aria-describedby={albumNameError ? 'album-name-error' : undefined}
              autoFocus
            />
            {albumNameError && (
              <span id="album-name-error" role="alert" className="text-xs text-[#9b2c22] mt-1.5 block font-medium">
                {albumNameError}
              </span>
            )}
          </div>
          <div>
            <label htmlFor="album-description-input" className="block text-xs font-semibold text-[#12211d] mb-1.5">
              Mô tả album
            </label>
            <Input.TextArea
              id="album-description-input"
              rows={3}
              maxLength={2000}
              showCount
              placeholder="Mô tả ngắn gọn về không gian hoặc khu vực trong album..."
              value={albumDescription}
              onChange={(event) => setAlbumDescription(event.target.value)}
            />
          </div>
        </div>

        <div className="hotel-rooms-modal-footer">
          <Button
            onClick={resetAlbumModal}
            disabled={isUpdatingGallery}
            className="!min-h-[44px] !px-4 !rounded-xl font-semibold"
          >
            Hủy
          </Button>
          <Button
            type="primary"
            loading={isUpdatingGallery}
            disabled={writesDisabled}
            onClick={handleCreateAlbum}
            className="!min-h-[44px] !px-4 !bg-[#0b5f53] hover:!bg-[#08473e] !border-[#0b5f53] !rounded-xl font-semibold"
          >
            {editingAlbumId ? 'Lưu album' : 'Tạo album'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}

import type { ComponentProps } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Select } from 'antd'
import { HotelPhotosPage } from './HotelPhotosPage'

const state = vi.hoisted(() => ({
  selects: [] as ComponentProps<typeof Select>[],
  images: [
    { mediaId: 'photo-1', albumId: null as string | null, sortOrder: 0, cover: true, url: undefined as string | undefined },
    { mediaId: 'photo-2', albumId: 'kitchen' as string | null, sortOrder: 1, cover: false, url: undefined as string | undefined },
  ],
  saved: [] as unknown[],
  upload: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}))

vi.mock('antd', async (importOriginal) => {
  const actual = await importOriginal<typeof import('antd')>()
  return {
    ...actual,
    App: Object.assign(actual.App, {
      useApp: () => ({ message: { success: state.success, error: state.error } }),
    }),
    Select: (props: ComponentProps<typeof Select>) => {
      state.selects.push(props)
      return <span id={props.id}>{props['aria-label']}</span>
    },
    message: { success: state.success, error: state.error },
  }
})

vi.mock('@/features/hotels', () => ({
  useHotelWorkspace: () => ({ hotelId: 'hotel', hotel: { name: 'Biển Xanh' } }),
  useHotelAlbums: () => ({
    query: { isSuccess: true, data: [{ id: 'kitchen', name: 'Nhà bếp' }] },
    mutation: { isPending: false },
  }),
  useHotelImagesQuery: () => ({
    data: state.images,
    canWrite: true,
    saveGallery: async (transform: (images: typeof state.images) => unknown[]) => {
      state.saved = transform(state.images)
    },
  }),
  uploadHotelMedia: state.upload,
}))

describe('moving existing hotel photos between albums', () => {
  beforeEach(() => {
    state.selects = []
    state.saved = []
    state.images[0].albumId = null
    state.images[0].url = undefined
    vi.clearAllMocks()
  })

  it.each([
    [null, 'kitchen', 'kitchen', 'Nhà bếp'],
    ['kitchen', 'ungrouped', null, 'Chưa phân loại'],
  ])('moves a photo from %s to %s without uploading it again', async (from, target, expected, name) => {
    state.images[0].albumId = from
    renderToStaticMarkup(<MemoryRouter><HotelPhotosPage /></MemoryRouter>)
    const control = state.selects.find((props) => props['aria-label'] === 'Chuyển ảnh 1 đến album')!
    expect(control.disabled).toBe(false)
    await control.onChange!(target, { value: target })
    expect(state.saved).toEqual([
      { ...state.images[0], albumId: expected },
      state.images[1],
    ])
    expect(state.upload).not.toHaveBeenCalled()
    expect(state.success).toHaveBeenCalledWith(`Đã chuyển ảnh vào "${name}".`)
    expect(state.error).not.toHaveBeenCalled()
  })

  it('renders clean layout without kicker, inline pill styles, or duplicate upload CTA', () => {
    state.images[0].url = 'https://cdn.example/hotel-photo-1.jpg'
    const html = renderToStaticMarkup(<MemoryRouter><HotelPhotosPage /></MemoryRouter>)

    expect(html).not.toContain('THƯ VIỆN HÌNH ẢNH')
    expect(html).toContain('Hình ảnh &amp; Album')
    expect(html).toContain('Ảnh bìa đại diện')
    expect(html).toContain('Xem trước giao diện khách')
    expect(html).toContain('Tải ảnh lên')
    expect(html).toContain('photos-album-pill is-active')
    expect(html).toContain('aria-pressed="true"')
    expect(html).toContain('for="upload-target-album"')
    expect(html).toContain('id="upload-target-album"')
    expect(html).toContain('loading="lazy"')

    expect(html).not.toContain('href="/hotels"')
    expect(html).not.toContain('PHÂN LOẠI ALBUM ẢNH')
    expect(html).not.toContain('Đã thiết lập ảnh bìa')
    expect(html).not.toContain('Thêm ảnh vào album này')
    expect(html).not.toContain('style="color:#ffffff"')
  })
})

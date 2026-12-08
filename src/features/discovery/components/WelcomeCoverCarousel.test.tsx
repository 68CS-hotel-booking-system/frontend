import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { SearchHotel } from '../api/search-api'
import { nextSlideIndex, normalizeSlideIndex, prevSlideIndex } from '../model/welcome-carousel'
import { WelcomeCoverCarousel } from './WelcomeCoverCarousel'

vi.mock('../hooks/use-public-discovery', () => ({
  useCover: (mediaId?: string) => ({
    data: mediaId ? { url: `https://example.test/${mediaId}.jpg` } : undefined,
    isPending: false,
    refetch: vi.fn(),
  }),
}))

function makeHotel(id: string, name: string, mediaId?: string): SearchHotel {
  return {
    id,
    name,
    address: '123 Đường Mẫu',
    city: { id: 'city-1', name: 'Hà Nội' },
    starRating: 4,
    coverImage: mediaId ? { mediaId } : null,
    minNightlyPrice: 1200000,
    totalPrice: 2400000,
    currency: 'VND',
  } as SearchHotel
}

describe('slide index helpers', () => {
  it('wraps around forward and backward cleanly', () => {
    expect(nextSlideIndex(0, 3)).toBe(1)
    expect(nextSlideIndex(2, 3)).toBe(0)
    expect(prevSlideIndex(0, 3)).toBe(2)
    expect(prevSlideIndex(2, 3)).toBe(1)
    expect(nextSlideIndex(0, 1)).toBe(0)
    expect(prevSlideIndex(0, 0)).toBe(0)
  })

  it('normalizes cloned track indices back to real dot indices', () => {
    expect(normalizeSlideIndex(0, 6)).toBe(5)
    expect(normalizeSlideIndex(1, 6)).toBe(0)
    expect(normalizeSlideIndex(6, 6)).toBe(5)
    expect(normalizeSlideIndex(7, 6)).toBe(0)
    expect(normalizeSlideIndex(0, 1)).toBe(0)
  })
})

describe('WelcomeCoverCarousel', () => {
  it('renders the fallback image without arrows or dots when no hotel cover is resolved', () => {
    const html = renderToStaticMarkup(<WelcomeCoverCarousel hotels={[]} />)
    expect(html).toContain('/assets/resort-warm.jpg')
    expect(html).not.toContain('stayhub-welcome-arrow')
    expect(html).not.toContain('stayhub-welcome-dots')
  })

  it('renders a single cover image without arrows or dots', () => {
    const html = renderToStaticMarkup(
      <WelcomeCoverCarousel hotels={[makeHotel('h1', 'Khách sạn Một', 'media-1')]} />,
    )
    expect(html).toContain('https://example.test/media-1.jpg')
    expect(html).not.toContain('stayhub-welcome-arrow')
    expect(html).not.toContain('stayhub-welcome-dots')
  })

  it('renders multiple hotel covers with head/tail clones, left/right arrows, and bottom dots', () => {
    const html = renderToStaticMarkup(
      <WelcomeCoverCarousel
        hotels={[
          makeHotel('h1', 'Khách sạn Một', 'media-1'),
          makeHotel('h2', 'Khách sạn Hai', 'media-2'),
          makeHotel('h3', 'Khách sạn Ba', 'media-3'),
        ]}
      />,
    )
    expect(html).toContain('transform:translateX(-100%)')
    expect(html.match(/class="stayhub-welcome-slide"/g)).toHaveLength(5)
    expect(html).toContain('https://example.test/media-1.jpg')
    expect(html).toContain('https://example.test/media-2.jpg')
    expect(html).toContain('https://example.test/media-3.jpg')
    expect(html).toContain('aria-label="Ảnh trước"')
    expect(html).toContain('aria-label="Ảnh tiếp theo"')
    expect(html.match(/role="tab"/g)).toHaveLength(3)
    expect(html).toContain('aria-selected="true"')
  })
})

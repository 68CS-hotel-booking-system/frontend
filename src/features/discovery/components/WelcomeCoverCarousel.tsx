import { useEffect, useState } from 'react'
import type { SearchHotel } from '../api/search-api'
import { useCover } from '../hooks/use-public-discovery'
import { normalizeSlideIndex } from '../model/welcome-carousel'
import { ClientReferenceIcon } from './ClientReferenceIcon'

const MAX_SLIDES = 6
const AUTO_SLIDE_MS = 4500

export function WelcomeCoverCarousel({ hotels }: { hotels: SearchHotel[] }) {
  const candidates = hotels.filter((hotel) => Boolean(hotel.coverImage?.mediaId)).slice(0, MAX_SLIDES)

  const cover0 = useCover(candidates[0]?.coverImage?.mediaId)
  const cover1 = useCover(candidates[1]?.coverImage?.mediaId)
  const cover2 = useCover(candidates[2]?.coverImage?.mediaId)
  const cover3 = useCover(candidates[3]?.coverImage?.mediaId)
  const cover4 = useCover(candidates[4]?.coverImage?.mediaId)
  const cover5 = useCover(candidates[5]?.coverImage?.mediaId)
  const coverResults = [cover0, cover1, cover2, cover3, cover4, cover5]

  const [failedUrls, setFailedUrls] = useState<Set<string>>(() => new Set())
  const [trackIndex, setTrackIndex] = useState(1)
  const [animate, setAnimate] = useState(true)
  const [paused, setPaused] = useState(false)

  const slides = candidates
    .map((hotel, index) => ({
      id: hotel.id,
      name: hotel.name,
      url: coverResults[index]?.data?.url,
    }))
    .filter((item): item is { id: string; name: string; url: string } => Boolean(item.url) && !failedUrls.has(item.url!))

  const hasControls = slides.length > 1
  const safeTrackIndex = !hasControls
    ? 0
    : trackIndex > slides.length + 1
      ? 1
      : trackIndex < 0
        ? slides.length
        : trackIndex
  const activeDotIndex = normalizeSlideIndex(safeTrackIndex, slides.length)

  const renderedSlides = hasControls
    ? [
        { ...slides[slides.length - 1], trackKey: `clone-prev-${slides[slides.length - 1].id}`, isClone: true },
        ...slides.map((slide) => ({ ...slide, trackKey: slide.id, isClone: false })),
        { ...slides[0], trackKey: `clone-next-${slides[0].id}`, isClone: true },
      ]
    : slides.map((slide) => ({ ...slide, trackKey: slide.id, isClone: false }))

  useEffect(() => {
    if (!hasControls || (safeTrackIndex !== 0 && safeTrackIndex !== slides.length + 1)) return
    const reducedMotion =
      typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const timer = window.setTimeout(() => {
      setAnimate(false)
      setTrackIndex(safeTrackIndex === 0 ? slides.length : 1)
    }, reducedMotion ? 0 : 600)
    return () => window.clearTimeout(timer)
  }, [hasControls, safeTrackIndex, slides.length])

  useEffect(() => {
    if (!hasControls || paused) return
    if (safeTrackIndex < 1 || safeTrackIndex > slides.length) return
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setTimeout(() => {
      setAnimate(true)
      setTrackIndex((prev) => (prev > slides.length ? 1 : prev + 1))
    }, AUTO_SLIDE_MS)
    return () => window.clearTimeout(timer)
  }, [hasControls, paused, safeTrackIndex, slides.length])

  function goNext() {
    if (safeTrackIndex > slides.length) return
    setAnimate(true)
    setTrackIndex(safeTrackIndex + 1)
  }

  function goPrev() {
    if (safeTrackIndex < 1) return
    setAnimate(true)
    setTrackIndex(safeTrackIndex - 1)
  }

  function goTo(dotIndex: number) {
    setAnimate(true)
    setTrackIndex(dotIndex + 1)
  }

  if (slides.length === 0) {
    return (
      <div className="stayhub-welcome-media">
        <img src="/assets/resort-warm.jpg" alt="" width={1200} height={800} decoding="async" fetchPriority="high" />
      </div>
    )
  }

  return (
    <div
      className={`stayhub-welcome-media${hasControls ? ' has-controls' : ''}`}
      role="region"
      aria-roledescription="carousel"
      aria-label="Ảnh bìa các chỗ nghỉ nổi bật"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false)
      }}
    >
      <div
        className={`stayhub-welcome-track${animate ? '' : ' is-instant'}`}
        style={{ transform: `translateX(-${safeTrackIndex * 100}%)` }}
        onTransitionEnd={(event) => {
          if (event.target !== event.currentTarget || event.propertyName !== 'transform') return
          if (!hasControls) return
          if (safeTrackIndex === slides.length + 1) {
            setAnimate(false)
            setTrackIndex(1)
          } else if (safeTrackIndex === 0) {
            setAnimate(false)
            setTrackIndex(slides.length)
          }
        }}
      >
        {renderedSlides.map((slide, index) => {
          const isVisible = index === safeTrackIndex
          return (
            <div className="stayhub-welcome-slide" key={slide.trackKey} aria-hidden={!isVisible}>
              <img
                src={slide.url}
                alt={slide.isClone ? '' : slide.name}
                width={1200}
                height={800}
                loading="eager"
                decoding="async"
                fetchPriority={isVisible ? 'high' : undefined}
                onError={() => {
                  setFailedUrls((prev) => {
                    const next = new Set(prev)
                    next.add(slide.url)
                    return next
                  })
                }}
              />
            </div>
          )
        })}
      </div>

      {hasControls && (
        <>
          <button
            type="button"
            className="stayhub-welcome-arrow stayhub-welcome-arrow--prev"
            aria-label="Ảnh trước"
            onClick={goPrev}
          >
            <ClientReferenceIcon name="chevronLeft" size={18} />
          </button>
          <button
            type="button"
            className="stayhub-welcome-arrow stayhub-welcome-arrow--next"
            aria-label="Ảnh tiếp theo"
            onClick={goNext}
          >
            <ClientReferenceIcon name="chevronRight" size={18} />
          </button>
          <div className="stayhub-welcome-dots" role="tablist" aria-label="Chọn ảnh bìa khách sạn">
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={index === activeDotIndex}
                aria-label={`Ảnh ${index + 1}: ${slide.name}`}
                className={`stayhub-welcome-dot${index === activeDotIndex ? ' is-active' : ''}`}
                onClick={() => goTo(index)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

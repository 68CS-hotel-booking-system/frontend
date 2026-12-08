export function nextSlideIndex(current: number, total: number): number {
  if (total <= 1) return 0
  return (current + 1) % total
}

export function prevSlideIndex(current: number, total: number): number {
  if (total <= 1) return 0
  return (current - 1 + total) % total
}

export function normalizeSlideIndex(trackIndex: number, total: number): number {
  if (total <= 1) return 0
  if (trackIndex <= 0) return total - 1
  if (trackIndex > total) return 0
  return trackIndex - 1
}

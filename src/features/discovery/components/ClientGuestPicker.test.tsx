import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { ClientGuestPicker } from './ClientGuestPicker'

describe('ClientGuestPicker search mode', () => {
  it('shows "Thêm khách" when adults + children equals 0', () => {
    const html = renderToStaticMarkup(
      <ClientGuestPicker
        value={{ adults: 0, children: 0 }}
        roomTypes={[]}
        selectedRoomId=""
        mode="search"
        variant="reference"
        label="Khách"
        onChange={vi.fn()}
      />,
    )

    expect(html).toContain('Thêm khách')
    expect(html).not.toContain('ref-is-set')
  })

  it('shows "1 khách" when 1 adult or 1 child is selected', () => {
    const adultHtml = renderToStaticMarkup(
      <ClientGuestPicker
        value={{ adults: 1, children: 0 }}
        roomTypes={[]}
        selectedRoomId=""
        mode="search"
        variant="reference"
        label="Khách"
        onChange={vi.fn()}
      />,
    )
    expect(adultHtml).toContain('1 khách')
    expect(adultHtml).toContain('ref-is-set')

    const childHtml = renderToStaticMarkup(
      <ClientGuestPicker
        value={{ adults: 0, children: 1 }}
        roomTypes={[]}
        selectedRoomId=""
        mode="search"
        variant="reference"
        label="Khách"
        onChange={vi.fn()}
      />,
    )
    expect(childHtml).toContain('1 khách')
    expect(childHtml).toContain('ref-is-set')
  })

  it('shows total of adults + children when multiple guests are selected', () => {
    const html = renderToStaticMarkup(
      <ClientGuestPicker
        value={{ adults: 2, children: 1 }}
        roomTypes={[]}
        selectedRoomId=""
        mode="search"
        variant="reference"
        label="Khách"
        onChange={vi.fn()}
      />,
    )

    expect(html).toContain('3 khách')
    expect(html).toContain('ref-is-set')
  })
})

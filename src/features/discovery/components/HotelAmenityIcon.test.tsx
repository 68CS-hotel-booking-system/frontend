import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { HotelAmenityIcon } from './HotelAmenityIcon'
import { resolveAmenityIconKey } from '../model/amenity-icon'

describe('HotelAmenityIcon', () => {
  it('maps all 12 seeded database amenity codes to dedicated non-fallback icons', () => {
    const seededCodes = [
      ['FREE_PARKING', 'parking'],
      ['SWIMMING_POOL', 'pool'],
      ['RESTAURANT', 'restaurant'],
      ['FITNESS_CENTER', 'gym'],
      ['RECEPTION_24H', 'reception'],
      ['AIRPORT_SHUTTLE', 'shuttle'],
      ['FREE_WIFI', 'wifi'],
      ['AIR_CONDITIONING', 'ac'],
      ['TELEVISION', 'tv'],
      ['MINIBAR', 'bar'],
      ['PRIVATE_BATHROOM', 'bathroom'],
      ['BALCONY', 'balcony'],
    ] as const

    for (const [code, expectedKey] of seededCodes) {
      expect(resolveAmenityIconKey(code)).toBe(expectedKey)
      const html = renderToStaticMarkup(<HotelAmenityIcon code={code} />)
      expect(html).toContain(`data-amenity-icon="${expectedKey}"`)
      expect(html).toContain('hotel-amenity-icon')
    }
  })

  it('matches custom Vietnamese amenity names when code is absent', () => {
    expect(resolveAmenityIconKey(undefined, 'Bồn tắm đá tự nhiên')).toBe('bathroom')
    expect(resolveAmenityIconKey(undefined, 'Bàn làm việc công thái học')).toBe('workspace')
    expect(resolveAmenityIconKey(undefined, 'Khu BBQ sân thượng')).toBe('bbq')
    expect(resolveAmenityIconKey(undefined, 'Xông hơi thảo dược & Spa')).toBe('spa')
    expect(resolveAmenityIconKey(undefined, 'Máy pha cà phê Espresso')).toBe('coffee')
    expect(resolveAmenityIconKey(undefined, 'Két sắt an ninh')).toBe('security')
    expect(resolveAmenityIconKey(undefined, 'Cho phép thú cưng')).toBe('pet')
  })

  it('falls back to a minimalist check mark for unrecognized custom amenities', () => {
    expect(resolveAmenityIconKey(undefined, 'Dịch vụ quản gia riêng')).toBe('default')
    const html = renderToStaticMarkup(<HotelAmenityIcon name="Dịch vụ quản gia riêng" />)
    expect(html).toContain('data-amenity-icon="default"')
  })
})

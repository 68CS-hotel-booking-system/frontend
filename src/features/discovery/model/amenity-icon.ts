export type AmenityIconKey =
  | 'parking'
  | 'pool'
  | 'restaurant'
  | 'gym'
  | 'reception'
  | 'shuttle'
  | 'wifi'
  | 'ac'
  | 'tv'
  | 'bar'
  | 'bathroom'
  | 'shower'
  | 'balcony'
  | 'elevator'
  | 'luggage'
  | 'spa'
  | 'coffee'
  | 'kitchen'
  | 'refrigerator'
  | 'laundry'
  | 'workspace'
  | 'security'
  | 'selfCheckin'
  | 'pet'
  | 'family'
  | 'nonSmoking'
  | 'bbq'
  | 'hairDryer'
  | 'garden'
  | 'bed'
  | 'bike'
  | 'beach'
  | 'default'

const CODE_ICON_MAP: Record<string, AmenityIconKey> = {
  FREE_PARKING: 'parking',
  PARKING: 'parking',
  SWIMMING_POOL: 'pool',
  POOL: 'pool',
  RESTAURANT: 'restaurant',
  BREAKFAST: 'restaurant',
  FITNESS_CENTER: 'gym',
  GYM: 'gym',
  RECEPTION_24H: 'reception',
  FRONT_DESK_24H: 'reception',
  AIRPORT_SHUTTLE: 'shuttle',
  SHUTTLE: 'shuttle',
  FREE_WIFI: 'wifi',
  WIFI: 'wifi',
  AIR_CONDITIONING: 'ac',
  AC: 'ac',
  TELEVISION: 'tv',
  TV: 'tv',
  MINIBAR: 'bar',
  BAR: 'bar',
  PRIVATE_BATHROOM: 'bathroom',
  BATHROOM: 'bathroom',
  BATHTUB: 'bathroom',
  SHOWER: 'shower',
  BALCONY: 'balcony',
  ELEVATOR: 'elevator',
  LUGGAGE_STORAGE: 'luggage',
  SPA: 'spa',
  COFFEE: 'coffee',
  KITCHEN: 'kitchen',
  REFRIGERATOR: 'refrigerator',
  LAUNDRY: 'laundry',
  WORKSPACE: 'workspace',
  SAFE: 'security',
  SECURITY: 'security',
  SELF_CHECKIN: 'selfCheckin',
  PET_FRIENDLY: 'pet',
  FAMILY: 'family',
  NON_SMOKING: 'nonSmoking',
  BBQ: 'bbq',
  HAIR_DRYER: 'hairDryer',
  GARDEN: 'garden',
  EXTRA_BED: 'bed',
  BIKE_RENTAL: 'bike',
  BEACH: 'beach',
}

const KEYWORD_RULES: ReadonlyArray<readonly [AmenityIconKey, readonly string[]]> = [
  ['wifi', ['wi-fi', 'wifi', 'internet', 'mang khong day', 'bang thong']],
  ['shuttle', ['san bay', 'dua don', 'airport', 'shuttle', 'trung chuyen']],
  ['parking', ['do xe', 'gui xe', 'bai xe', 'o to', 'parking', 'garage', 'valet']],
  ['pool', ['ho boi', 'be boi', 'swimming', 'pool', 'vo cuc']],
  ['beach', ['bai bien', 'giap bien', 'huong bien', 'beach', 'ocean view', 'sea view']],
  ['spa', ['spa', 'xong hoi', 'sauna', 'massage', 'mat xa', 'jacuzzi', 'suc khoe', 'tri lieu']],
  ['shower', ['voi sen', 'tam dung', 'nuoc nong', 'shower']],
  ['bathroom', ['bon tam', 'phong tam', 'nha tam', 've sinh', 'bath', 'tub', 'toilet']],
  ['hairDryer', ['may say', 'quat', 'fan', 'hair dryer']],
  ['ac', ['dieu hoa', 'may lanh', 'air condition', 'suoi', 'heating', 'hvac']],
  ['tv', ['tivi', 'ti vi', 'tv', 'truyen hinh', 'netflix', 'smart tv', 'man hinh phang', 'may chieu']],
  ['coffee', ['ca phe', 'cafe', 'coffee', 'tra', 'am dun', 'sieu toc', 'pha tra', 'kettle']],
  ['bar', ['minibar', 'mini bar', 'quay bar', 'bar', 'ruou', 'cocktail', 'wine']],
  ['restaurant', ['nha hang', 'bua sang', 'an sang', 'buffet', 'breakfast', 'dining', 'an uong']],
  ['bbq', ['bbq', 'nuong', 'lo suoi', 'fireplace', 'tiec nuong']],
  ['kitchen', ['nha bep', 'bep', 'nau an', 'lo vi song', 'kitchen', 'microwave', 'dung cu nau']],
  ['refrigerator', ['tu lanh', 'fridge', 'freezer']],
  ['gym', ['gym', 'the hinh', 'tap luyen', 'the thao', 'fitness', 'yoga']],
  ['reception', ['le tan', '24/7', '24h', 'reception', 'concierge', 'front desk']],
  ['laundry', ['may giat', 'giat ui', 'giat la', 'ban ui', 'ban la', 'may say quan ao', 'laundry', 'iron']],
  ['workspace', ['ban lam viec', 'phong lam viec', 'cong thai hoc', 'phong hop', 'workspace', 'desk', 'laptop']],
  ['elevator', ['thang may', 'elevator', 'lift']],
  ['luggage', ['hanh ly', 'gui do', 'luggage', 'locker']],
  ['selfCheckin', ['khoa tu', 'the tu', 'tu nhan phong', 'smart lock', 'keypad', 'self check']],
  ['security', ['ket sat', 'an ninh', 'camera', 'bao chay', 'binh chua chay', 'safe', 'security', 'smoke alarm']],
  ['nonSmoking', ['khong hut thuoc', 'cam hut thuoc', 'non-smoking', 'no smoking']],
  ['pet', ['thu cung', 'vat nuoi', 'cho meo', 'pet']],
  ['family', ['tre em', 'noi em be', 'cui', 'giu tre', 'family', 'crib', 'kid']],
  ['balcony', ['ban cong', 'san thuong', 'hien', 'balcony', 'terrace', 'rooftop']],
  ['garden', ['san vuon', 'view nui', 'canh quan', 'garden', 'courtyard', 'patio']],
  ['bike', ['xe dap', 'thue xe', 'bike', 'bicycle']],
  ['bed', ['giuong phu', 'nem', 'chan ga', 'goi', 'sofa bed', 'king bed', 'bedding']],
]

function normalizeAmenityText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim()
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function matchesKeyword(normalizedName: string, keyword: string): boolean {
  if (normalizedName === keyword) return true
  const pattern = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(keyword)}(?:$|[^a-z0-9])`)
  return pattern.test(normalizedName)
}

export function resolveAmenityIconKey(code?: string | null, name?: string | null): AmenityIconKey {
  const normalizedCode = code?.trim().toUpperCase()
  if (normalizedCode && CODE_ICON_MAP[normalizedCode]) {
    return CODE_ICON_MAP[normalizedCode]
  }
  const normalizedName = name ? normalizeAmenityText(name) : ''
  if (normalizedName) {
    for (const [key, keywords] of KEYWORD_RULES) {
      if (keywords.some((kw) => matchesKeyword(normalizedName, kw))) {
        return key
      }
    }
  }
  return 'default'
}

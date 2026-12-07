import {
  ArrowUpDown,
  Baby,
  Bath,
  BedDouble,
  Bike,
  Car,
  Check,
  CigaretteOff,
  Coffee,
  ConciergeBell,
  CookingPot,
  Dumbbell,
  Flame,
  KeyRound,
  Laptop,
  Luggage,
  PawPrint,
  Plane,
  Refrigerator,
  ShieldCheck,
  ShowerHead,
  Snowflake,
  Sparkles,
  Sun,
  Trees,
  Tv,
  Umbrella,
  Utensils,
  WashingMachine,
  Waves,
  Wifi,
  Wind,
  Wine,
  type LucideIcon,
} from 'lucide-react'
import { resolveAmenityIconKey, type AmenityIconKey } from '../model/amenity-icon'

const AMENITY_ICONS: Record<AmenityIconKey, LucideIcon> = {
  parking: Car,
  pool: Waves,
  restaurant: Utensils,
  gym: Dumbbell,
  reception: ConciergeBell,
  shuttle: Plane,
  wifi: Wifi,
  ac: Snowflake,
  tv: Tv,
  bar: Wine,
  bathroom: Bath,
  shower: ShowerHead,
  balcony: Sun,
  elevator: ArrowUpDown,
  luggage: Luggage,
  spa: Sparkles,
  coffee: Coffee,
  kitchen: CookingPot,
  refrigerator: Refrigerator,
  laundry: WashingMachine,
  workspace: Laptop,
  security: ShieldCheck,
  selfCheckin: KeyRound,
  pet: PawPrint,
  family: Baby,
  nonSmoking: CigaretteOff,
  bbq: Flame,
  hairDryer: Wind,
  garden: Trees,
  bed: BedDouble,
  bike: Bike,
  beach: Umbrella,
  default: Check,
}

export function HotelAmenityIcon({
  code,
  name,
  className,
}: {
  code?: string | null
  name?: string | null
  className?: string
}) {
  const iconKey = resolveAmenityIconKey(code, name)
  const Icon = AMENITY_ICONS[iconKey]
  return (
    <Icon
      className={className ? `hotel-amenity-icon ${className}` : 'hotel-amenity-icon'}
      data-amenity-icon={iconKey}
      strokeWidth={1.75}
      aria-hidden="true"
    />
  )
}

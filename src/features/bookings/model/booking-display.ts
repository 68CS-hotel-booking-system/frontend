export const bookingStatusLabels: Record<string, string> = {
  PENDING_PAYMENT: 'Chờ thanh toán',
  CONFIRMED: 'Đã xác nhận',
  CHECKED_IN: 'Đã nhận phòng',
  CHECKED_OUT: 'Đã trả phòng',
  CANCELLED: 'Đã hủy',
  EXPIRED: 'Hết hạn',
  NO_SHOW: 'Khách không đến',
}

export const bookingStatusStyles: Record<string, { badgeClass: string; dotClass: string }> = {
  PENDING_PAYMENT: {
    badgeClass: 'bg-[#fff7ed] text-[#9a3412] border-[#fed7aa]',
    dotClass: 'bg-[#d97706]',
  },
  CONFIRMED: {
    badgeClass: 'bg-[#eef8f5] text-[#0b5f53] border-[#cfe5dd]',
    dotClass: 'bg-[#0b5f53]',
  },
  CHECKED_IN: {
    badgeClass: 'bg-[#eff6ff] text-[#1d4ed8] border-[#bfdbfe]',
    dotClass: 'bg-[#2563eb]',
  },
  CHECKED_OUT: {
    badgeClass: 'bg-[#ecfdf5] text-[#047857] border-[#a7f3d0]',
    dotClass: 'bg-[#059669]',
  },
  CANCELLED: {
    badgeClass: 'bg-[#fef2f2] text-[#9b2c22] border-[#fecaca]',
    dotClass: 'bg-[#dc2626]',
  },
  EXPIRED: {
    badgeClass: 'bg-[#f1f5f9] text-[#475569] border-[#cbd5e1]',
    dotClass: 'bg-[#64748b]',
  },
  NO_SHOW: {
    badgeClass: 'bg-[#fef2f2] text-[#9a3412] border-[#fecaca]',
    dotClass: 'bg-[#ea580c]',
  },
}

export function formatBookingDate(isoDate: string): string {
  const parts = isoDate.split('-')
  if (parts.length !== 3) return isoDate
  const [year, month, day] = parts
  if (!year || !month || !day) return isoDate
  return `${day}/${month}/${year}`
}

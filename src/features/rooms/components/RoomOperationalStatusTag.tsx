import { Tag } from 'antd'
import { roomOperationLabels, type RoomOperationalStatus } from '../model/room-status'

const STATUS_CLASS_MAP: Record<RoomOperationalStatus, string> = {
  OPERATING: 'rooms-op-tag--operating',
  SCHEDULED: 'rooms-op-tag--scheduled',
  STOPPED: 'rooms-op-tag--stopped',
}

export function RoomOperationalStatusTag({ status }: { status?: RoomOperationalStatus }) {
  const statusClass = status ? STATUS_CLASS_MAP[status] : 'rooms-op-tag--unknown'
  return (
    <Tag className={`rooms-op-tag ${statusClass}`}>
      {status ? roomOperationLabels[status] : 'Chưa tải trạng thái vận hành'}
    </Tag>
  )
}

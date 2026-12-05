import { SignedMediaImage } from '@/shared/ui/SignedMediaImage'
import { useUserAvatar } from '../hooks/use-user-avatar'

export function UserAvatar({
  userId,
  name,
  fallback,
  size,
  loading = 'lazy',
}: {
  userId: string
  name: string
  fallback?: string
  size?: number
  loading?: 'lazy' | 'eager'
}) {
  const { data } = useUserAvatar(userId)
  const fallbackText = fallback ?? (name.trim().charAt(0).toUpperCase() || 'N')

  return data?.mediaId
    ? (
      <SignedMediaImage
        key={data.mediaId}
        mediaId={data.mediaId}
        scope={`avatar:${userId}`}
        alt=""
        width={size}
        height={size}
        loading={loading}
        className="block h-full w-full rounded-full object-cover"
        fallback={fallbackText}
      />
    )
    : fallbackText
}

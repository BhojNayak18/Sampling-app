import { Badge } from '@/components/ui/badge'
import { cn, STATUS_LABELS, STATUS_COLORS, type RequestStatus } from '@/lib/utils'

interface StatusBadgeProps {
  status: RequestStatus
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <Badge
      variant="secondary"
      className={cn(STATUS_COLORS[status], className)}
    >
      {STATUS_LABELS[status]}
    </Badge>
  )
}

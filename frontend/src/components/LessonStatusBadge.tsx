import { Badge } from '@/components/ui/badge';
import type { LessonStatus } from '@/types';

const STATUS_MAP: Record<LessonStatus, { label: string; variant: 'default' | 'success' | 'warning' | 'danger' | 'info' }> = {
  pending: { label: 'Pending', variant: 'warning' },
  confirmed: { label: 'Confirmed', variant: 'info' },
  completed: { label: 'Completed', variant: 'success' },
  cancelled: { label: 'Cancelled', variant: 'danger' },
  disputed: { label: 'Disputed', variant: 'danger' },
};

export function LessonStatusBadge({ status }: { status: LessonStatus }) {
  const { label, variant } = STATUS_MAP[status] ?? { label: status, variant: 'default' as const };
  return <Badge variant={variant}>{label}</Badge>;
}

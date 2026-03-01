import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { lessonsApi } from '@/api/lessons';
import { messagingApi } from '@/api/messaging';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LessonStatusBadge } from '@/components/LessonStatusBadge';
import { CheckCircle, XCircle, AlertTriangle, MessageSquare } from 'lucide-react';

function Countdown({ deadline }: { deadline: string }) {
  const ends = new Date(deadline);
  const now = new Date();
  const diff = ends.getTime() - now.getTime();
  if (diff <= 0) return <span className="text-xs text-gray-400">Expired</span>;
  const hours = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  return <span className="text-xs text-orange-600">{hours}h {mins}m remaining to confirm</span>;
}

export function LessonDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const lessonId = Number(id);

  const { data: lesson, isLoading } = useQuery({
    queryKey: ['lesson', lessonId],
    queryFn: () => lessonsApi.get(lessonId),
    enabled: !!lessonId,
  });

  const mutationOptions = {
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['lesson', lessonId] }),
  };

  const confirmMutation = useMutation({ mutationFn: () => lessonsApi.confirm(lessonId), ...mutationOptions });
  const cancelMutation = useMutation({ mutationFn: () => lessonsApi.cancel(lessonId), ...mutationOptions });
  const disputeMutation = useMutation({ mutationFn: () => lessonsApi.dispute(lessonId), ...mutationOptions });

  const messageMutation = useMutation({
    mutationFn: (otherUserId: number) =>
      messagingApi.getOrCreate({ other_user_id: otherUserId, lesson_id: lessonId }),
    onSuccess: (conv) => navigate(`/messages/${conv.id}`),
  });

  if (isLoading) return <div className="py-20 text-center text-gray-500">Loading...</div>;
  if (!lesson) return <div className="py-20 text-center text-gray-500">Lesson not found.</div>;

  const isStudent = lesson.student.id === user?.id;
  const isTeacher = lesson.teacher.user.id === user?.id;
  const myConfirmed = isStudent ? !!lesson.student_confirmed_at : isTeacher ? !!lesson.teacher_confirmed_at : false;
  const canConfirm = (isStudent || isTeacher) && lesson.status === 'confirmed' && lesson.confirmation_deadline && !myConfirmed;
  const canCancel = (isStudent || isTeacher) && (lesson.status === 'pending' || lesson.status === 'confirmed');
  const canDispute = (isStudent || isTeacher) && lesson.status === 'confirmed';
  const canReview = isStudent && lesson.status === 'completed';
  const otherPartyUserId = isStudent ? lesson.teacher.user.id : lesson.student.id;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Lesson Detail</h1>
        <LessonStatusBadge status={lesson.status} />
      </div>

      <Card>
        <CardBody className="space-y-3">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-500">Student</p>
              <p className="font-medium text-gray-900">{lesson.student.full_name}</p>
            </div>
            <div>
              <p className="text-gray-500">Teacher</p>
              <p className="font-medium text-gray-900">{lesson.teacher.user.full_name}</p>
            </div>
            <div>
              <p className="text-gray-500">Scheduled</p>
              <p className="font-medium text-gray-900">{new Date(lesson.scheduled_at).toLocaleString()}</p>
            </div>
            <div>
              <p className="text-gray-500">Duration</p>
              <p className="font-medium text-gray-900">{lesson.duration_minutes} minutes</p>
            </div>
            <div>
              <p className="text-gray-500">Type</p>
              <p className="font-medium text-gray-900 capitalize">{lesson.lesson_type}</p>
            </div>
            {lesson.language && (
              <div>
                <p className="text-gray-500">Language</p>
                <p className="font-medium text-gray-900">{lesson.language.name}</p>
              </div>
            )}
          </div>
          {lesson.notes && (
            <div className="mt-3 rounded-lg bg-gray-50 p-3">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Notes</p>
              <p className="mt-1 text-sm text-gray-700">{lesson.notes}</p>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Confirmation status */}
      {lesson.confirmation_deadline && (
        <Card>
          <CardHeader>
            <h2 className="font-semibold text-gray-900">Lesson Confirmation</h2>
          </CardHeader>
          <CardBody className="space-y-3">
            <Countdown deadline={lesson.confirmation_deadline} />
            <div className="flex gap-4 text-sm">
              <div className="flex items-center gap-1">
                {lesson.student_confirmed_at ? (
                  <CheckCircle className="h-4 w-4 text-green-500" />
                ) : (
                  <div className="h-4 w-4 rounded-full border-2 border-gray-300" />
                )}
                <span>Student {lesson.student_confirmed_at ? 'confirmed' : 'pending'}</span>
              </div>
              <div className="flex items-center gap-1">
                {lesson.teacher_confirmed_at ? (
                  <CheckCircle className="h-4 w-4 text-green-500" />
                ) : (
                  <div className="h-4 w-4 rounded-full border-2 border-gray-300" />
                )}
                <span>Teacher {lesson.teacher_confirmed_at ? 'confirmed' : 'pending'}</span>
              </div>
            </div>
          </CardBody>
        </Card>
      )}

      {/* Actions */}
      <div className="flex flex-wrap gap-3">
        {canConfirm && (
          <Button onClick={() => confirmMutation.mutate()} isLoading={confirmMutation.isPending}>
            <CheckCircle className="mr-1.5 h-4 w-4" />
            Confirm lesson happened
          </Button>
        )}
        {canDispute && (
          <Button variant="danger" onClick={() => disputeMutation.mutate()} isLoading={disputeMutation.isPending}>
            <AlertTriangle className="mr-1.5 h-4 w-4" />
            Dispute
          </Button>
        )}
        {canCancel && (
          <Button variant="secondary" onClick={() => cancelMutation.mutate()} isLoading={cancelMutation.isPending}>
            <XCircle className="mr-1.5 h-4 w-4" />
            Cancel lesson
          </Button>
        )}
        {canReview && (
          <Link to={`/lessons/${lesson.id}/review`}>
            <Button variant="secondary">Leave a review</Button>
          </Link>
        )}
        {(isStudent || isTeacher) && (
          <Button
            variant="secondary"
            onClick={() => messageMutation.mutate(otherPartyUserId)}
            isLoading={messageMutation.isPending}
          >
            <MessageSquare className="mr-1.5 h-4 w-4" />
            Message
          </Button>
        )}
      </div>
    </div>
  );
}

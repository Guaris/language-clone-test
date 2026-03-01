import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { teachersApi } from '@/api/teachers';
import { reviewsApi } from '@/api/reviews';
import { messagingApi } from '@/api/messaging';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { StarRating } from '@/components/ui/star-rating';
import { Button } from '@/components/ui/button';
import { User, BookOpen, MessageSquare, Clock } from 'lucide-react';

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function TeacherProfilePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const teacherId = Number(id);

  const { data: teacher, isLoading } = useQuery({
    queryKey: ['teacher', teacherId],
    queryFn: () => teachersApi.get(teacherId),
    enabled: !!teacherId,
  });

  const { data: availability } = useQuery({
    queryKey: ['teacher-availability', teacherId],
    queryFn: () => teachersApi.getAvailability(teacherId),
    enabled: !!teacherId,
  });

  const { data: reviews } = useQuery({
    queryKey: ['reviews', teacherId],
    queryFn: () => reviewsApi.list(teacherId),
    enabled: !!teacherId,
  });

  const messageMutation = useMutation({
    mutationFn: (otherUserId: number) => messagingApi.getOrCreate({ other_user_id: otherUserId }),
    onSuccess: (conv) => navigate(`/messages/${conv.id}`),
  });

  const { data: textPlans } = useQuery({
    queryKey: ['teacher-text-plans', teacherId],
    queryFn: () => messagingApi.listTeacherPlans(teacherId),
    enabled: !!teacherId,
  });

  const purchaseMutation = useMutation({
    mutationFn: (planId: number) => messagingApi.purchaseSubscription(planId),
    onSuccess: (sub) => {
      if (sub.conversation_id) navigate(`/messages/${sub.conversation_id}`);
    },
  });

  const isOwnProfile = user && teacher && user.id === teacher.user.id;
  const showTextPlans = user && !isOwnProfile && textPlans && textPlans.length > 0;

  if (isLoading) return <div className="py-20 text-center text-gray-500">Loading...</div>;
  if (!teacher) return <div className="py-20 text-center text-gray-500">Teacher not found.</div>;

  const teachingLangs = teacher.teacher_languages.filter((tl) => tl.is_teaching);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <Card>
        <CardBody>
          <div className="flex gap-6">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600">
              {teacher.user.avatar ? (
                <img src={teacher.user.avatar} alt="" className="h-24 w-24 rounded-full object-cover" />
              ) : (
                <User className="h-12 w-12" />
              )}
            </div>
            <div className="flex-1 space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">{teacher.user.full_name}</h1>
                  {teacher.is_professional && <Badge variant="info" className="mt-1">Professional Teacher</Badge>}
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-blue-600">${teacher.hourly_rate}<span className="text-base font-normal text-gray-400">/hr</span></p>
                  <div className="mt-2 flex gap-2">
                    <Button onClick={() => navigate(`/book/${teacher.id}`)}>Book a lesson</Button>
                    {user && user.id !== teacher.user.id && (
                      <Button
                        variant="secondary"
                        onClick={() => messageMutation.mutate(teacher.user.id)}
                        isLoading={messageMutation.isPending}
                      >
                        <MessageSquare className="mr-1.5 h-4 w-4" />
                        Message
                      </Button>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4 text-sm text-gray-500">
                {teacher.average_rating !== null && (
                  <div className="flex items-center gap-1">
                    <StarRating value={Math.round(teacher.average_rating)} size="sm" />
                    <span>{teacher.average_rating.toFixed(1)} ({reviews?.count ?? 0} reviews)</span>
                  </div>
                )}
                <span className="flex items-center gap-1"><BookOpen className="h-4 w-4" />{teacher.total_lessons} lessons</span>
              </div>
              {teachingLangs.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {teachingLangs.map((tl) => (
                    <Badge key={tl.id}>{tl.language.name} · {tl.proficiency}</Badge>
                  ))}
                </div>
              )}
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Bio */}
      {teacher.user.bio && (
        <Card>
          <CardHeader><h2 className="font-semibold text-gray-900">About</h2></CardHeader>
          <CardBody><p className="text-gray-600">{teacher.user.bio}</p></CardBody>
        </Card>
      )}

      {/* Text Lessons */}
      {showTextPlans && (
        <Card>
          <CardHeader><h2 className="font-semibold text-gray-900">Text Lessons</h2></CardHeader>
          <CardBody className="space-y-3">
            {textPlans!.map((plan) => (
              <div key={plan.id} className="flex items-center justify-between rounded-lg border border-gray-100 bg-gray-50 px-4 py-3">
                <div className="space-y-0.5">
                  <p className="font-medium text-gray-900">{plan.name}</p>
                  <p className="flex items-center gap-1 text-sm text-gray-500">
                    <Clock className="h-3.5 w-3.5" />
                    {plan.duration_days} {plan.duration_days === 1 ? 'day' : 'days'} of access
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-lg font-bold text-blue-600">${plan.price}</span>
                  <Button
                    size="sm"
                    onClick={() => purchaseMutation.mutate(plan.id)}
                    isLoading={purchaseMutation.isPending}
                  >
                    Buy
                  </Button>
                </div>
              </div>
            ))}
          </CardBody>
        </Card>
      )}

      {/* Availability */}
      {availability && availability.length > 0 && (
        <Card>
          <CardHeader><h2 className="font-semibold text-gray-900">Weekly Availability</h2></CardHeader>
          <CardBody>
            <div className="grid grid-cols-7 gap-2 text-center text-sm">
              {DAY_NAMES.map((day, i) => {
                const slots = availability.filter((a) => a.day_of_week === i && a.is_active);
                return (
                  <div key={day}>
                    <p className="font-medium text-gray-700 mb-1">{day}</p>
                    {slots.length === 0 ? (
                      <span className="text-gray-300">—</span>
                    ) : (
                      slots.map((s) => (
                        <div key={s.id} className="text-xs bg-green-50 text-green-700 rounded px-1 py-0.5 mb-1">
                          {s.start_time.slice(0, 5)}–{s.end_time.slice(0, 5)}
                        </div>
                      ))
                    )}
                  </div>
                );
              })}
            </div>
          </CardBody>
        </Card>
      )}

      {/* Reviews */}
      <Card>
        <CardHeader>
          <h2 className="font-semibold text-gray-900">Reviews ({reviews?.count ?? 0})</h2>
        </CardHeader>
        <CardBody className="space-y-4">
          {reviews?.results.length === 0 && <p className="text-gray-500">No reviews yet.</p>}
          {reviews?.results.map((review) => (
            <div key={review.id} className="border-b border-gray-100 pb-4 last:border-0 last:pb-0">
              <div className="flex items-center gap-2 mb-1">
                <StarRating value={review.rating} size="sm" />
                <span className="text-sm font-medium text-gray-700">{review.reviewer_name}</span>
                <span className="text-xs text-gray-400">{new Date(review.created_at).toLocaleDateString()}</span>
              </div>
              <p className="text-sm text-gray-600">{review.content}</p>
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}

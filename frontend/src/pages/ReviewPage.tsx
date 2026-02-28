import { useState, type FormEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { lessonsApi } from '@/api/lessons';
import { reviewsApi } from '@/api/reviews';
import { Card, CardBody } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StarRating } from '@/components/ui/star-rating';

export function ReviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const lessonId = Number(id);

  const { data: lesson } = useQuery({
    queryKey: ['lesson', lessonId],
    queryFn: () => lessonsApi.get(lessonId),
    enabled: !!lessonId,
  });

  const [rating, setRating] = useState(5);
  const [content, setContent] = useState('');
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: reviewsApi.create,
    onSuccess: () => navigate(`/lessons/${lessonId}`),
    onError: (err: unknown) => {
      const data = (err as { response?: { data?: unknown } })?.response?.data;
      setError(data ? Object.values(data as Record<string, unknown[]>).flat().join(' ') : 'Failed to submit review.');
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!content.trim()) { setError('Please write a review.'); return; }
    mutation.mutate({ lesson_id: lessonId, rating, content });
  };

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Leave a Review</h1>
        {lesson && <p className="text-gray-500 mt-1">for your lesson with {lesson.teacher.user.full_name}</p>}
      </div>

      <Card>
        <CardBody>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">Your rating</label>
              <StarRating value={rating} interactive onChange={setRating} />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Your review</label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={5}
                placeholder="Share your experience with this teacher..."
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none resize-none"
              />
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button type="submit" className="w-full" isLoading={mutation.isPending}>Submit review</Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}

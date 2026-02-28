import { useState, type FormEvent, type ChangeEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { teachersApi } from '@/api/teachers';
import { lessonsApi } from '@/api/lessons';
import { Card, CardBody } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export function BookingPage() {
  const { teacherId } = useParams<{ teacherId: string }>();
  const navigate = useNavigate();
  const id = Number(teacherId);

  const { data: teacher } = useQuery({
    queryKey: ['teacher', id],
    queryFn: () => teachersApi.get(id),
    enabled: !!id,
  });

  const { data: languages } = useQuery({
    queryKey: ['languages'],
    queryFn: teachersApi.listLanguages,
  });

  const [form, setForm] = useState({
    language_id: '',
    scheduled_at: '',
    duration_minutes: '60',
    lesson_type: 'regular',
    notes: '',
  });
  const [error, setError] = useState('');

  const bookMutation = useMutation({
    mutationFn: lessonsApi.book,
    onSuccess: (lesson) => navigate(`/lessons/${lesson.id}`),
    onError: (err: unknown) => {
      const data = (err as { response?: { data?: unknown } })?.response?.data;
      setError(data ? Object.values(data as Record<string, unknown[]>).flat().join(' ') : 'Booking failed.');
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.language_id || !form.scheduled_at) { setError('Please fill all fields.'); return; }
    setError('');
    bookMutation.mutate({
      teacher_id: id,
      language_id: Number(form.language_id),
      scheduled_at: new Date(form.scheduled_at).toISOString(),
      duration_minutes: Number(form.duration_minutes),
      lesson_type: form.lesson_type,
      notes: form.notes,
    });
  };

  const set = (key: string) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Book a lesson</h1>
        {teacher && <p className="text-gray-500 mt-1">with {teacher.user.full_name}</p>}
      </div>

      <Card>
        <CardBody>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Language</label>
              <select value={form.language_id} onChange={set('language_id')} className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none" required>
                <option value="">Select language...</option>
                {languages?.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Date & Time</label>
              <input type="datetime-local" value={form.scheduled_at} onChange={set('scheduled_at')} className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none" required />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-gray-700">Duration</label>
                <select value={form.duration_minutes} onChange={set('duration_minutes')} className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none">
                  <option value="30">30 min</option>
                  <option value="45">45 min</option>
                  <option value="60">60 min</option>
                  <option value="90">90 min</option>
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-gray-700">Lesson type</label>
                <select value={form.lesson_type} onChange={set('lesson_type')} className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none">
                  <option value="trial">Trial lesson</option>
                  <option value="regular">Regular lesson</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Notes for teacher (optional)</label>
              <textarea value={form.notes} onChange={set('notes')} rows={3} className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none resize-none" placeholder="Your goals, level, topics you want to cover..." />
            </div>

            {teacher && (
              <div className="rounded-lg bg-gray-50 p-3">
                <p className="text-sm text-gray-600">
                  Total: <span className="font-semibold text-gray-900">
                    ${(parseFloat(teacher.hourly_rate) * Number(form.duration_minutes) / 60).toFixed(2)}
                  </span>
                </p>
              </div>
            )}

            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button type="submit" className="w-full" isLoading={bookMutation.isPending}>Confirm booking</Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { lessonsApi } from '@/api/lessons';
import { teachersApi } from '@/api/teachers';
import { messagingApi } from '@/api/messaging';
import { Card, CardBody } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LessonStatusBadge } from '@/components/LessonStatusBadge';

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function TeacherDashboardPage() {
  const queryClient = useQueryClient();

  const { data: lessons } = useQuery({
    queryKey: ['teacher-lessons'],
    queryFn: () => lessonsApi.list(),
  });

  const { data: myAvailability } = useQuery({
    queryKey: ['my-availability-slots'],
    queryFn: async () => {
      const profile = await teachersApi.getMyProfile().catch(() => null);
      if (!profile) return [];
      return teachersApi.getAvailability(profile.id);
    },
  });

  const [newSlot, setNewSlot] = useState({ day_of_week: 0, start_time: '09:00', end_time: '17:00' });

  const addSlotMutation = useMutation({
    mutationFn: () => teachersApi.createAvailability({ ...newSlot, is_active: true }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['my-availability-slots'] }),
  });

  const deleteSlotMutation = useMutation({
    mutationFn: teachersApi.deleteAvailability,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['my-availability-slots'] }),
  });

  const confirmMutation = useMutation({
    mutationFn: lessonsApi.confirm,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['teacher-lessons'] }),
  });

  const { data: myPlans } = useQuery({
    queryKey: ['my-text-plans'],
    queryFn: messagingApi.listMyPlans,
  });

  const DURATION_OPTIONS = [1, 3, 7, 14, 30];
  const [newPlan, setNewPlan] = useState({ name: '', duration_days: 7, price: '' });
  const [showAddPlan, setShowAddPlan] = useState(false);

  const createPlanMutation = useMutation({
    mutationFn: () => messagingApi.createPlan({ ...newPlan, price: Number(newPlan.price) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-text-plans'] });
      setNewPlan({ name: '', duration_days: 7, price: '' });
      setShowAddPlan(false);
    },
  });

  const togglePlanMutation = useMutation({
    mutationFn: ({ id, is_active }: { id: number; is_active: boolean }) =>
      messagingApi.updatePlan(id, { is_active }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['my-text-plans'] }),
  });

  const pendingLessons = lessons?.results.filter((l) => l.status === 'pending' || l.status === 'confirmed') ?? [];
  const pastLessons = lessons?.results.filter((l) => l.status === 'completed' || l.status === 'cancelled') ?? [];

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-gray-900">Teacher Dashboard</h1>

      {/* Pending confirmations */}
      {pendingLessons.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold text-gray-900">Upcoming & Pending</h2>
          <div className="space-y-3">
            {pendingLessons.map((lesson) => (
              <Card key={lesson.id}>
                <CardBody className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">with {lesson.student_name}</p>
                    <p className="text-sm text-gray-500">
                      {new Date(lesson.scheduled_at).toLocaleString()} · {lesson.duration_minutes} min
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <LessonStatusBadge status={lesson.status} />
                      {lesson.status === 'confirmed' && !lesson.teacher_confirmed_at && lesson.confirmation_deadline && (
                        <span className="text-xs text-orange-600">Awaiting your confirmation</span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {lesson.status === 'confirmed' && !lesson.teacher_confirmed_at && (
                      <Button
                        size="sm"
                        onClick={() => confirmMutation.mutate(lesson.id)}
                        isLoading={confirmMutation.isPending}
                      >
                        Confirm
                      </Button>
                    )}
                    <Link to={`/lessons/${lesson.id}`}>
                      <Button variant="secondary" size="sm">View</Button>
                    </Link>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Availability */}
      <section>
        <h2 className="mb-3 text-lg font-semibold text-gray-900">Availability</h2>
        <Card>
          <CardBody className="space-y-4">
            {myAvailability?.map((slot) => (
              <div key={slot.id} className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2">
                <span className="text-sm text-gray-700">
                  {DAY_NAMES[slot.day_of_week]} · {slot.start_time.slice(0, 5)}–{slot.end_time.slice(0, 5)}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => deleteSlotMutation.mutate(slot.id)}
                  className="text-red-600 hover:bg-red-50"
                >
                  Remove
                </Button>
              </div>
            ))}
            <div className="flex flex-wrap gap-2 border-t pt-4">
              <select
                value={newSlot.day_of_week}
                onChange={(e) => setNewSlot((s) => ({ ...s, day_of_week: Number(e.target.value) }))}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
              >
                {DAY_NAMES.map((d, i) => <option key={i} value={i}>{d}</option>)}
              </select>
              <input
                type="time"
                value={newSlot.start_time}
                onChange={(e) => setNewSlot((s) => ({ ...s, start_time: e.target.value }))}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
              />
              <span className="flex items-center text-sm text-gray-500">to</span>
              <input
                type="time"
                value={newSlot.end_time}
                onChange={(e) => setNewSlot((s) => ({ ...s, end_time: e.target.value }))}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
              />
              <Button size="sm" onClick={() => addSlotMutation.mutate()} isLoading={addSlotMutation.isPending}>
                Add slot
              </Button>
            </div>
          </CardBody>
        </Card>
      </section>

      {/* Text Lesson Plans */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Text Lesson Plans</h2>
          <Button size="sm" variant="secondary" onClick={() => setShowAddPlan((v) => !v)}>
            {showAddPlan ? 'Cancel' : 'Add plan'}
          </Button>
        </div>
        <Card>
          <CardBody className="space-y-3">
            {myPlans?.length === 0 && !showAddPlan && (
              <p className="text-sm text-gray-400">No plans yet. Add one to start offering text lesson access.</p>
            )}
            {myPlans?.map((plan) => (
              <div key={plan.id} className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2">
                <div>
                  <span className="text-sm font-medium text-gray-800">{plan.name}</span>
                  <span className="ml-2 text-sm text-gray-500">· {plan.duration_days}d · ${plan.price}</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => togglePlanMutation.mutate({ id: plan.id, is_active: !plan.is_active })}
                  className={plan.is_active ? 'text-green-600' : 'text-gray-400'}
                >
                  {plan.is_active ? 'Active' : 'Inactive'}
                </Button>
              </div>
            ))}
            {showAddPlan && (
              <div className="flex flex-wrap gap-2 border-t pt-3">
                <input
                  type="text"
                  placeholder="Plan name"
                  value={newPlan.name}
                  onChange={(e) => setNewPlan((p) => ({ ...p, name: e.target.value }))}
                  className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm flex-1 min-w-32"
                />
                <select
                  value={newPlan.duration_days}
                  onChange={(e) => setNewPlan((p) => ({ ...p, duration_days: Number(e.target.value) }))}
                  className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                >
                  {DURATION_OPTIONS.map((d) => (
                    <option key={d} value={d}>{d} {d === 1 ? 'day' : 'days'}</option>
                  ))}
                </select>
                <input
                  type="number"
                  placeholder="Price ($)"
                  value={newPlan.price}
                  onChange={(e) => setNewPlan((p) => ({ ...p, price: e.target.value }))}
                  className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm w-28"
                  min="0"
                  step="0.01"
                />
                <Button
                  size="sm"
                  onClick={() => createPlanMutation.mutate()}
                  isLoading={createPlanMutation.isPending}
                  disabled={!newPlan.name || !newPlan.price}
                >
                  Save plan
                </Button>
              </div>
            )}
          </CardBody>
        </Card>
      </section>

      {/* Past lessons */}
      {pastLessons.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold text-gray-900">Past Lessons</h2>
          <div className="space-y-3">
            {pastLessons.map((lesson) => (
              <Card key={lesson.id}>
                <CardBody className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">with {lesson.student_name}</p>
                    <p className="text-sm text-gray-500">{new Date(lesson.scheduled_at).toLocaleString()}</p>
                    <LessonStatusBadge status={lesson.status} />
                  </div>
                  <Link to={`/lessons/${lesson.id}`}>
                    <Button variant="secondary" size="sm">View</Button>
                  </Link>
                </CardBody>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

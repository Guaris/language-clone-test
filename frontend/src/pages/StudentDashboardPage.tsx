import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { lessonsApi } from '@/api/lessons';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardBody } from '@/components/ui/card';
import { LessonStatusBadge } from '@/components/LessonStatusBadge';
import { Button } from '@/components/ui/button';
import { CalendarDays } from 'lucide-react';

export function StudentDashboardPage() {
  const { user } = useAuth();

  const { data: upcomingData } = useQuery({
    queryKey: ['lessons', 'upcoming'],
    queryFn: () => lessonsApi.list({ status: 'confirmed' }),
  });

  const { data: pastData } = useQuery({
    queryKey: ['lessons', 'past'],
    queryFn: () => lessonsApi.list({ status: 'completed' }),
  });

  const { data: pendingData } = useQuery({
    queryKey: ['lessons', 'pending'],
    queryFn: () => lessonsApi.list({ status: 'pending' }),
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Welcome back, {user?.first_name}!</h1>
        <p className="text-gray-500">Manage your upcoming and past lessons.</p>
      </div>

      {/* Pending */}
      {pendingData && pendingData.results.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold text-gray-900">Pending Lessons</h2>
          <div className="space-y-3">
            {pendingData.results.map((lesson) => (
              <LessonRow key={lesson.id} lesson={lesson} />
            ))}
          </div>
        </section>
      )}

      {/* Upcoming */}
      <section>
        <h2 className="mb-3 text-lg font-semibold text-gray-900">Upcoming Lessons</h2>
        {upcomingData?.results.length === 0 ? (
          <Card>
            <CardBody className="flex flex-col items-center gap-3 py-10 text-center">
              <CalendarDays className="h-10 w-10 text-gray-300" />
              <p className="text-gray-500">No upcoming lessons</p>
              <Link to="/teachers"><Button>Find a teacher</Button></Link>
            </CardBody>
          </Card>
        ) : (
          <div className="space-y-3">
            {upcomingData?.results.map((lesson) => (
              <LessonRow key={lesson.id} lesson={lesson} />
            ))}
          </div>
        )}
      </section>

      {/* Past */}
      {pastData && pastData.results.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold text-gray-900">Past Lessons</h2>
          <div className="space-y-3">
            {pastData.results.map((lesson) => (
              <LessonRow key={lesson.id} lesson={lesson} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function LessonRow({ lesson }: { lesson: any }) {
  return (
    <Card>
      <CardBody className="flex items-center justify-between">
        <div className="space-y-1">
          <p className="font-medium text-gray-900">with {lesson.teacher_name}</p>
          <p className="text-sm text-gray-500">
            {new Date(lesson.scheduled_at).toLocaleString()} · {lesson.duration_minutes} min
            {lesson.language_name && ` · ${lesson.language_name}`}
          </p>
          <LessonStatusBadge status={lesson.status} />
        </div>
        <Link to={`/lessons/${lesson.id}`}>
          <Button variant="secondary" size="sm">View</Button>
        </Link>
      </CardBody>
    </Card>
  );
}

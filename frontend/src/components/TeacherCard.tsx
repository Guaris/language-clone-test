import { useNavigate } from 'react-router-dom';
import type { TeacherProfile } from '@/types';
import { Card, CardBody } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { StarRating } from '@/components/ui/star-rating';
import { Button } from '@/components/ui/button';
import { User } from 'lucide-react';

interface TeacherCardProps {
  teacher: TeacherProfile;
}

export function TeacherCard({ teacher }: TeacherCardProps) {
  const navigate = useNavigate();
  const teachingLangs = teacher.teacher_languages.filter((tl) => tl.is_teaching);

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardBody className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-blue-600">
            {teacher.user.avatar ? (
              <img src={teacher.user.avatar} alt="" className="h-14 w-14 rounded-full object-cover" />
            ) : (
              <User className="h-7 w-7" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-gray-900 truncate">{teacher.user.full_name}</h3>
            {teacher.average_rating !== null && (
              <div className="flex items-center gap-1 mt-0.5">
                <StarRating value={Math.round(teacher.average_rating)} size="sm" />
                <span className="text-xs text-gray-500">{teacher.average_rating.toFixed(1)}</span>
              </div>
            )}
          </div>
          {teacher.is_professional && <Badge variant="info">Pro</Badge>}
        </div>

        {teachingLangs.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {teachingLangs.map((tl) => (
              <Badge key={tl.id}>{tl.language.name}</Badge>
            ))}
          </div>
        )}

        {teacher.user.bio && (
          <p className="text-sm text-gray-600 line-clamp-2">{teacher.user.bio}</p>
        )}

        <div className="flex items-center justify-between mt-1">
          <span className="text-sm font-medium text-gray-900">
            ${teacher.hourly_rate}<span className="text-gray-400 font-normal">/hr</span>
          </span>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => navigate(`/teachers/${teacher.id}`)}>
              View
            </Button>
            <Button size="sm" onClick={() => navigate(`/book/${teacher.id}`)}>
              Book
            </Button>
          </div>
        </div>
      </CardBody>
    </Card>
  );
}

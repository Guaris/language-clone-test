export interface User {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: 'student' | 'teacher' | 'both';
  avatar: string | null;
  bio: string;
  native_language: number | null;
  native_language_name: string | null;
  created_at: string;
}

export interface Language {
  id: number;
  code: string;
  name: string;
}

export interface TeacherLanguage {
  id: number;
  language: Language;
  is_teaching: boolean;
  proficiency: 'native' | 'fluent' | 'advanced';
}

export interface TeacherProfile {
  id: number;
  user: User;
  hourly_rate: string;
  is_professional: boolean;
  specialties: string;
  specialties_list: string[];
  video_intro_url: string;
  teacher_languages: TeacherLanguage[];
  total_lessons: number;
  average_rating: number | null;
  created_at: string;
}

export interface Availability {
  id: number;
  day_of_week: number;
  day_name: string;
  start_time: string;
  end_time: string;
  is_active: boolean;
}

export type LessonStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'disputed';

export interface Lesson {
  id: number;
  student: User;
  teacher: TeacherProfile;
  language: Language | null;
  scheduled_at: string;
  ends_at: string;
  duration_minutes: 30 | 45 | 60 | 90;
  lesson_type: 'trial' | 'regular';
  status: LessonStatus;
  notes: string;
  confirmation_deadline: string | null;
  student_confirmed_at: string | null;
  teacher_confirmed_at: string | null;
  auto_confirmed_at: string | null;
  created_at: string;
}

export interface LessonSummary {
  id: number;
  student_name: string;
  teacher_name: string;
  language_name: string | null;
  scheduled_at: string;
  ends_at: string;
  duration_minutes: number;
  lesson_type: string;
  status: LessonStatus;
  confirmation_deadline: string | null;
  student_confirmed_at: string | null;
  teacher_confirmed_at: string | null;
}

export interface Review {
  id: number;
  reviewer_name: string;
  reviewer_avatar: string | null;
  teacher: number;
  rating: number;
  content: string;
  created_at: string;
}

export interface Message {
  id: number;
  sender: User;
  body: string;
  created_at: string;
  read_at: string | null;
}

export interface Conversation {
  id: number;
  other_user: User;
  lesson: { id: number; scheduled_at: string } | null;
  last_message: Message | null;
  unread_count: number;
  created_at: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface TextLessonPlan {
  id: number;
  teacher: number;
  teacher_name: string;
  name: string;
  duration_days: number;
  price: string;
  is_active: boolean;
  created_at: string;
}

export interface TextLessonSubscription {
  id: number;
  plan: TextLessonPlan;
  status: 'active' | 'expired' | 'cancelled';
  purchased_at: string;
  starts_at: string;
  expires_at: string;
  days_remaining: number;
  conversation_id: number | null;
}

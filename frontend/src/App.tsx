import { type ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/components/AuthProvider';
import { Layout } from '@/components/layout/Layout';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { TeacherSearchPage } from '@/pages/TeacherSearchPage';
import { TeacherProfilePage } from '@/pages/TeacherProfilePage';
import { BookingPage } from '@/pages/BookingPage';
import { StudentDashboardPage } from '@/pages/StudentDashboardPage';
import { TeacherDashboardPage } from '@/pages/TeacherDashboardPage';
import { LessonDetailPage } from '@/pages/LessonDetailPage';
import { ReviewPage } from '@/pages/ReviewPage';
import { MessagingPage } from '@/pages/MessagingPage';
import { useAuth } from '@/hooks/useAuth';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <div className="py-20 text-center text-gray-400">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<LandingPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="teachers" element={<TeacherSearchPage />} />
        <Route path="teachers/:id" element={<TeacherProfilePage />} />
        <Route path="book/:teacherId" element={<RequireAuth><BookingPage /></RequireAuth>} />
        <Route path="dashboard" element={<RequireAuth><StudentDashboardPage /></RequireAuth>} />
        <Route path="dashboard/teacher" element={<RequireAuth><TeacherDashboardPage /></RequireAuth>} />
        <Route path="lessons/:id" element={<RequireAuth><LessonDetailPage /></RequireAuth>} />
        <Route path="lessons/:id/review" element={<RequireAuth><ReviewPage /></RequireAuth>} />
        <Route path="messages" element={<RequireAuth><MessagingPage /></RequireAuth>} />
        <Route path="messages/:conversationId" element={<RequireAuth><MessagingPage /></RequireAuth>} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

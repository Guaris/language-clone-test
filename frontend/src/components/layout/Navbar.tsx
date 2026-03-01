import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { messagingApi } from '@/api/messaging';
import { Button } from '@/components/ui/button';
import { GraduationCap } from 'lucide-react';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const { data: unreadData } = useQuery({
    queryKey: ['unread-count'],
    queryFn: messagingApi.unreadCount,
    enabled: !!user,
    refetchInterval: 30_000,
  });
  const unreadCount = unreadData?.unread_count ?? 0;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-gray-200 bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2 font-bold text-blue-600 text-xl">
          <GraduationCap className="h-6 w-6" />
          LinguaLink
        </Link>

        <div className="flex items-center gap-3">
          <Link to="/teachers" className="text-sm text-gray-600 hover:text-gray-900">
            Find Teachers
          </Link>
          {user ? (
            <>
              <Link to="/dashboard" className="text-sm text-gray-600 hover:text-gray-900">
                Dashboard
              </Link>
              {(user.role === 'teacher' || user.role === 'both') && (
                <Link to="/dashboard/teacher" className="text-sm text-gray-600 hover:text-gray-900">
                  Teacher View
                </Link>
              )}
              <Link to="/messages" className="relative text-sm text-gray-600 hover:text-gray-900">
                Messages
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>
              <Button variant="ghost" size="sm" onClick={handleLogout}>
                Log out
              </Button>
              <span className="text-sm font-medium text-gray-700">{user.full_name}</span>
            </>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm">Log in</Button>
              </Link>
              <Link to="/register">
                <Button size="sm">Sign up</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

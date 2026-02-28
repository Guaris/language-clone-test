import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { GraduationCap } from 'lucide-react';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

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

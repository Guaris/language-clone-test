import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { teachersApi } from '@/api/teachers';
import { TeacherCard } from '@/components/TeacherCard';
import { Button } from '@/components/ui/button';
import { Search } from 'lucide-react';

export function LandingPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  const { data: featured } = useQuery({
    queryKey: ['teachers', 'featured'],
    queryFn: () => teachersApi.list({ page: 1 }),
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/teachers${search ? `?q=${encodeURIComponent(search)}` : ''}`);
  };

  return (
    <div className="space-y-16">
      {/* Hero */}
      <section className="py-20 text-center">
        <h1 className="text-5xl font-bold tracking-tight text-gray-900">
          Learn any language with a<br />
          <span className="text-blue-600">native-speaking tutor</span>
        </h1>
        <p className="mt-4 text-lg text-gray-500">
          Find professional teachers, book lessons, and start speaking today.
        </p>
        <form onSubmit={handleSearch} className="mt-8 flex items-center justify-center gap-3">
          <div className="relative w-80">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Which language do you want to learn?"
              className="w-full rounded-lg border border-gray-300 py-3 pl-10 pr-4 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <Button type="submit" size="lg">Search</Button>
        </form>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-3 gap-6 rounded-2xl bg-blue-600 p-10 text-white">
        {[
          { label: 'Languages', value: '50+' },
          { label: 'Qualified Teachers', value: '1,000+' },
          { label: 'Lessons Completed', value: '50,000+' },
        ].map(({ label, value }) => (
          <div key={label} className="text-center">
            <p className="text-4xl font-bold">{value}</p>
            <p className="mt-1 text-blue-100">{label}</p>
          </div>
        ))}
      </section>

      {/* Featured teachers */}
      {featured && featured.results.length > 0 && (
        <section>
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-900">Featured Teachers</h2>
            <Button variant="ghost" onClick={() => navigate('/teachers')}>
              View all →
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featured.results.slice(0, 6).map((teacher) => (
              <TeacherCard key={teacher.id} teacher={teacher} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

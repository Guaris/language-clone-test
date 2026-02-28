import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { teachersApi } from '@/api/teachers';
import { TeacherCard } from '@/components/TeacherCard';
import { Button } from '@/components/ui/button';
import { Card, CardBody } from '@/components/ui/card';

export function TeacherSearchPage() {
  const [filters, setFilters] = useState({ language: '', max_price: '', is_professional: undefined as boolean | undefined });
  const [applied, setApplied] = useState(filters);

  const { data, isLoading } = useQuery({
    queryKey: ['teachers', applied],
    queryFn: () => teachersApi.list({
      language: applied.language || undefined,
      max_price: applied.max_price || undefined,
      is_professional: applied.is_professional,
    }),
  });

  const { data: languages } = useQuery({
    queryKey: ['languages'],
    queryFn: teachersApi.listLanguages,
  });

  return (
    <div className="flex gap-6">
      {/* Filters sidebar */}
      <aside className="w-64 shrink-0">
        <Card>
          <CardBody className="space-y-4">
            <h2 className="font-semibold text-gray-900">Filters</h2>
            <div>
              <label className="text-sm font-medium text-gray-700">Language</label>
              <select
                value={filters.language}
                onChange={(e) => setFilters((f) => ({ ...f, language: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                <option value="">All languages</option>
                {languages?.map((l) => (
                  <option key={l.id} value={l.code}>{l.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Max price ($/hr)</label>
              <input
                type="number"
                value={filters.max_price}
                onChange={(e) => setFilters((f) => ({ ...f, max_price: e.target.value }))}
                placeholder="e.g. 50"
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="pro"
                checked={filters.is_professional === true}
                onChange={(e) => setFilters((f) => ({ ...f, is_professional: e.target.checked ? true : undefined }))}
              />
              <label htmlFor="pro" className="text-sm text-gray-700">Professional teachers only</label>
            </div>
            <Button className="w-full" onClick={() => setApplied(filters)}>Apply filters</Button>
            <Button
              variant="ghost"
              className="w-full"
              onClick={() => {
                const reset = { language: '', max_price: '', is_professional: undefined };
                setFilters(reset);
                setApplied(reset);
              }}
            >
              Clear
            </Button>
          </CardBody>
        </Card>
      </aside>

      {/* Results */}
      <div className="flex-1">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900">
            {isLoading ? 'Searching...' : `${data?.count ?? 0} teachers found`}
          </h1>
        </div>
        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-48 animate-pulse rounded-xl bg-gray-200" />
            ))}
          </div>
        ) : data?.results.length === 0 ? (
          <div className="py-20 text-center text-gray-500">No teachers found. Try adjusting your filters.</div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {data?.results.map((teacher) => (
              <TeacherCard key={teacher.id} teacher={teacher} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

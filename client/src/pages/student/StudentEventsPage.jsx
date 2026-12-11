import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { eventApi } from '../../api/services';
import { getErrorMessage, resolveAssetUrl } from '../../api/client';
import { CategoryBadge, EmptyState, Spinner, formatDateTime } from '../../components/UI';
import toast from 'react-hot-toast';
import { CalendarDays, Compass, MapPin, Search, Users } from 'lucide-react';

const CATEGORIES = ['All', 'Technical', 'Cultural', 'Sports', 'Workshop', 'Seminar', 'Hackathon', 'Other'];

export default function StudentEventsPage() {
  const [events, setEvents] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    category: 'All',
    feeType: 'all',
    page: 1,
  });

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const params = { page: filters.page, limit: 9 };
      if (filters.search.trim()) params.search = filters.search.trim();
      if (filters.category !== 'All') params.category = filters.category;
      if (filters.feeType !== 'all') params.feeType = filters.feeType;

      const res = await eventApi.list(params);
      setEvents(res.data?.data || []);
      setMeta(res.data?.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load events'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [filters.category, filters.feeType, filters.page]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setFilters((f) => ({ ...f, page: 1 }));
    fetchEvents();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Approved Campus Events</h2>
          <p className="text-sm text-slate-500">
            Discover upcoming workshops, hackathons, cultural nights, and tournaments
          </p>
        </div>
        <span className="text-sm font-medium text-slate-500">
          {meta.total} event{meta.total === 1 ? '' : 's'} available
        </span>
      </div>

      {/* Filters */}
      <form onSubmit={handleSearchSubmit} className="card grid grid-cols-1 gap-3 p-4 md:grid-cols-4">
        <div className="relative md:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            placeholder="Search events by title or description..."
            className="input-field pl-9"
          />
        </div>

        <select
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })}
          className="input-field"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c === 'All' ? 'All Categories' : c}
            </option>
          ))}
        </select>

        <div className="flex gap-2">
          <select
            value={filters.feeType}
            onChange={(e) => setFilters({ ...filters, feeType: e.target.value, page: 1 })}
            className="input-field"
          >
            <option value="all">Any Fee</option>
            <option value="free">Free Only</option>
            <option value="paid">Paid Events</option>
          </select>
          <button type="submit" className="btn-primary shrink-0">
            Search
          </button>
        </div>
      </form>

      {/* Grid */}
      {loading ? (
        <Spinner label="Loading campus events..." />
      ) : events.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No matching events found"
          description="Try clearing your search or selecting a different category."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {events.map((ev) => {
              const spotsLeft = Math.max(0, ev.capacity - ev.registeredCount);
              return (
                <div
                  key={ev._id}
                  className="card flex flex-col overflow-hidden transition hover:shadow-md"
                >
                  <div className="relative h-44 bg-gradient-to-br from-indigo-600 to-violet-700">
                    {ev.bannerImage && (
                      <img
                        src={resolveAssetUrl(ev.bannerImage)}
                        alt={ev.title}
                        className="h-full w-full object-cover"
                      />
                    )}
                    <div className="absolute left-3 top-3">
                      <CategoryBadge category={ev.category} />
                    </div>
                    <div className="absolute right-3 top-3 rounded-full bg-slate-900/80 px-2.5 py-0.5 text-xs font-semibold text-white">
                      {ev.fee > 0 ? `$${ev.fee}` : 'FREE'}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="line-clamp-1 text-lg font-bold text-slate-900">{ev.title}</h3>
                    <p className="mt-1 line-clamp-2 text-sm text-slate-600">{ev.description}</p>

                    <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                      <p className="flex items-center gap-2">
                        <CalendarDays className="h-3.5 w-3.5 text-indigo-600" />
                        <span>{formatDateTime(ev.startDate)}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 text-indigo-600" />
                        <span>{ev.venue?.name || 'TBA'}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Users className="h-3.5 w-3.5 text-indigo-600" />
                        <span>
                          {spotsLeft > 0 ? `${spotsLeft} spots left` : 'Event Full'} ({ev.registeredCount}/
                          {ev.capacity})
                        </span>
                      </p>
                    </div>

                    <div className="mt-5 pt-3 border-t border-slate-100">
                      <Link to={`/student/events/${ev._id}`} className="btn-primary w-full">
                        View & Register
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {meta.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={meta.page <= 1}
                onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
                className="btn-secondary"
              >
                Previous
              </button>
              <span className="text-sm font-medium text-slate-600">
                Page {meta.page} of {meta.totalPages}
              </span>
              <button
                type="button"
                disabled={meta.page >= meta.totalPages}
                onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
                className="btn-secondary"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { analyticsApi } from '../../api/services';
import { getErrorMessage } from '../../api/client';
import { Spinner, StatCard } from '../../components/UI';
import toast from 'react-hot-toast';
import { Bus, Calendar, Hotel, Ticket } from 'lucide-react';

const STATUS_COLORS = ['#10b981', '#f59e0b', '#6366f1', '#94a3b8', '#ef4444'];

export default function AdminAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await analyticsApi.admin();
        setData(res.data?.data);
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load admin analytics'));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <Spinner label="Aggregating campus analytics..." />;
  if (!data) return null;

  const {
    summary,
    eventsByStatus,
    registrationsOverTime,
    topEvents,
    busOccupancy,
    roomOccupancy,
  } = data;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Campus Analytics Dashboard</h2>
        <p className="text-sm text-slate-500">
          Real-time MongoDB aggregation metrics across events, registrations, shuttles, and stays
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Events" value={summary.totalEvents} icon={Calendar} accent="indigo" />
        <StatCard
          title="Active Registrations"
          value={summary.totalRegistrations}
          icon={Ticket}
          accent="emerald"
        />
        <StatCard title="Bus Routes" value={summary.totalRoutes} icon={Bus} accent="sky" />
        <StatCard
          title="Accommodations"
          value={summary.totalAccommodations}
          icon={Hotel}
          accent="amber"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Events by Status */}
        <div className="card p-5">
          <h3 className="mb-4 text-base font-bold text-slate-900">Events by Status</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={eventsByStatus}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={95}
                  paddingAngle={4}
                  label={({ status, count }) => `${status} (${count})`}
                >
                  {eventsByStatus.map((entry, idx) => (
                    <Cell key={entry.status} fill={STATUS_COLORS[idx % STATUS_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Registrations Over Time */}
        <div className="card p-5">
          <h3 className="mb-4 text-base font-bold text-slate-900">Registrations Over Time</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={registrationsOverTime}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="registrations"
                  stroke="#4f46e5"
                  fill="#c7d2fe"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Events */}
        <div className="card p-5">
          <h3 className="mb-4 text-base font-bold text-slate-900">Top Events by Registrations</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topEvents.map((e) => ({
                  ...e,
                  shortTitle: e.title.length > 16 ? `${e.title.slice(0, 16)}…` : e.title,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="shortTitle" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="registeredCount" name="Registered" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="capacity" name="Capacity" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bus & Room Occupancy */}
        <div className="card p-5">
          <h3 className="mb-4 text-base font-bold text-slate-900">
            Shuttle & Accommodation Occupancy
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={[
                  ...busOccupancy.map((b) => ({
                    name: b.routeName,
                    Occupied: b.reservedSeats,
                    Total: b.totalSeats,
                  })),
                  ...roomOccupancy.map((r) => ({
                    name: r.name,
                    Occupied: r.bookedGuests,
                    Total: r.totalCapacity,
                  })),
                ]}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Occupied" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Total" fill="#e2e8f0" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

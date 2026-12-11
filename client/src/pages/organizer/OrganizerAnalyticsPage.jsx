import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { analyticsApi } from '../../api/services';
import { getErrorMessage } from '../../api/client';
import { Spinner, StatCard } from '../../components/UI';
import toast from 'react-hot-toast';
import { Calendar, CheckCircle2, Star, Users } from 'lucide-react';

export default function OrganizerAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await analyticsApi.organizer();
        setData(res.data?.data);
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load organizer analytics'));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <Spinner label="Loading organizer analytics..." />;
  if (!data) return null;

  const { summary, events } = data;
  const chartData = events.map((e) => ({
    name: e.title.length > 18 ? `${e.title.slice(0, 18)}…` : e.title,
    Capacity: e.capacity,
    Registered: e.registeredCount,
    Attended: e.attendanceCount,
    AttendanceRate: e.attendanceRate,
    Rating: e.averageRating,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Organizer Analytics</h2>
        <p className="text-sm text-slate-500">
          Registrations vs. capacity, attendance conversion, and student satisfaction
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Events" value={summary.totalEvents} icon={Calendar} accent="indigo" />
        <StatCard
          title="Total Registrations"
          value={summary.totalRegistrations}
          icon={Users}
          accent="sky"
        />
        <StatCard
          title="Attendance Rate"
          value={`${summary.overallAttendanceRate}%`}
          subtitle={`${summary.totalAttendances} checked in`}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Average Rating"
          value={summary.overallAverageRating || '—'}
          subtitle="Across rated events"
          icon={Star}
          accent="amber"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="mb-4 text-base font-bold text-slate-900">
            Registrations vs. Capacity & Attendance
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Capacity" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Registered" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Attended" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="mb-4 text-base font-bold text-slate-900">
            Attendance Rate (%) & Average Rating
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis yAxisId="left" domain={[0, 100]} tick={{ fontSize: 11 }} />
                <YAxis yAxisId="right" orientation="right" domain={[0, 5]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar
                  yAxisId="left"
                  dataKey="AttendanceRate"
                  name="Attendance %"
                  fill="#0ea5e9"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  yAxisId="right"
                  dataKey="Rating"
                  name="Avg Rating (0-5)"
                  fill="#f59e0b"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

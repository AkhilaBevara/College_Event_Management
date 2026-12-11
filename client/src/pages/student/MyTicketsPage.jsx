import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { registrationApi } from '../../api/services';
import { getErrorMessage } from '../../api/client';
import { EmptyState, Spinner, StatusBadge, formatDateTime } from '../../components/UI';
import toast from 'react-hot-toast';
import { CalendarDays, CheckCircle2, Copy, MapPin, Ticket, XCircle } from 'lucide-react';

export default function MyTicketsPage() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);

  const loadTickets = async () => {
    setLoading(true);
    try {
      const res = await registrationApi.myTickets();
      setTickets(res.data?.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to fetch tickets'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, []);

  const handleCancel = async (ticketId) => {
    setCancellingId(ticketId);
    try {
      await registrationApi.cancel(ticketId);
      toast.success('Registration cancelled');
      await loadTickets();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not cancel registration'));
    } finally {
      setCancellingId(null);
    }
  };

  const copyToken = (token) => {
    navigator.clipboard.writeText(token);
    toast.success('QR ticket token copied');
  };

  if (loading) return <Spinner label="Loading your QR tickets..." />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">My Event Tickets</h2>
        <p className="text-sm text-slate-500">
          Present your QR pass at the venue entrance for attendance check-in
        </p>
      </div>

      {tickets.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title="No event tickets yet"
          description="Register for any approved event to generate your unique QR entry pass."
          action={
            <Link to="/student" className="btn-primary">
              Browse Events
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {tickets.map((t) => (
            <div key={t._id} className="card flex flex-col gap-4 p-5 sm:flex-row">
              <div className="flex shrink-0 flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-3">
                <img
                  src={t.qrDataUrl}
                  alt="QR Pass"
                  className={`h-36 w-36 rounded-lg bg-white p-1 ${
                    t.status === 'Cancelled' ? 'opacity-30 grayscale' : ''
                  }`}
                />
                <button
                  type="button"
                  onClick={() => copyToken(t.qrToken)}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-500"
                >
                  <Copy className="h-3 w-3" /> Copy QR Code
                </button>
              </div>

              <div className="flex flex-1 flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusBadge status={t.status} />
                    {t.attended && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Attended
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 text-lg font-bold text-slate-900">
                    {t.event?.title || 'Event'}
                  </h3>
                  <div className="mt-2 space-y-1 text-xs text-slate-600">
                    <p className="flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5 text-indigo-600" />
                      {formatDateTime(t.event?.startDate)}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-indigo-600" />
                      {t.event?.venue?.name || 'Campus Venue'}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  {t.event && (
                    <Link to={`/student/events/${t.event._id}`} className="btn-secondary text-xs">
                      Event Details
                    </Link>
                  )}
                  {t.status === 'Registered' && !t.attended && t.event?.status !== 'Completed' && (
                    <button
                      type="button"
                      disabled={cancellingId === t._id}
                      onClick={() => handleCancel(t._id)}
                      className="btn-danger text-xs"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      {cancellingId === t._id ? 'Cancelling...' : 'Cancel Ticket'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

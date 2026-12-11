import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { eventApi, registrationApi } from '../../api/services';
import { getErrorMessage } from '../../api/client';
import {
  CategoryBadge,
  EmptyState,
  Modal,
  Spinner,
  StatusBadge,
  formatDateTime,
} from '../../components/UI';
import toast from 'react-hot-toast';
import {
  CheckCircle,
  Compass,
  Edit3,
  PlusCircle,
  Send,
  Users,
} from 'lucide-react';

export default function OrganizerEventsPage() {
  const [events, setEvents] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [regModal, setRegModal] = useState({ open: false, title: '', rows: [] });
  const [actionId, setActionId] = useState(null);

  const loadEvents = async () => {
    setLoading(true);
    try {
      const params = { mine: true, limit: 50 };
      if (statusFilter !== 'All') params.status = statusFilter;
      const res = await eventApi.list(params);
      setEvents(res.data?.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load your events'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, [statusFilter]);

  const handleSubmitForApproval = async (id) => {
    setActionId(id);
    try {
      await eventApi.submit(id);
      toast.success('Event submitted for admin approval');
      await loadEvents();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to submit event'));
    } finally {
      setActionId(null);
    }
  };

  const handleMarkCompleted = async (id) => {
    setActionId(id);
    try {
      const res = await eventApi.complete(id);
      toast.success(res.data?.message || 'Event marked completed & certificates generated!');
      await loadEvents();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not complete event'));
    } finally {
      setActionId(null);
    }
  };

  const openRegistrations = async (ev) => {
    try {
      const res = await registrationApi.eventRegistrations(ev._id);
      setRegModal({ open: true, title: ev.title, rows: res.data?.data || [] });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to fetch registrations'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">My Club Events</h2>
          <p className="text-sm text-slate-500">
            Create events, track approval status, manage registrations, and issue certificates
          </p>
        </div>
        <Link to="/organizer/create" className="btn-primary">
          <PlusCircle className="h-4 w-4" /> Create New Event
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {['All', 'Draft', 'Pending', 'Approved', 'Rejected', 'Completed'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              statusFilter === st
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner label="Loading your events..." />
      ) : events.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No events found"
          description="Create your first campus event and submit it to faculty/admin for approval."
          action={
            <Link to="/organizer/create" className="btn-primary">
              Create Event
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {events.map((ev) => (
            <div key={ev._id} className="card p-5">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={ev.status} />
                    <CategoryBadge category={ev.category} />
                    <span className="text-xs text-slate-500">
                      {ev.fee > 0 ? `$${ev.fee}` : 'Free'}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{ev.title}</h3>
                  <p className="text-xs text-slate-600">
                    {formatDateTime(ev.startDate)} · Venue: <strong>{ev.venue?.name}</strong> ·
                    Registrations: <strong>{ev.registeredCount}/{ev.capacity}</strong>
                  </p>
                  {ev.status === 'Rejected' && ev.adminComment && (
                    <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                      <strong>Admin Feedback:</strong> {ev.adminComment}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openRegistrations(ev)}
                    className="btn-secondary text-xs"
                  >
                    <Users className="h-3.5 w-3.5" /> Roster ({ev.registeredCount})
                  </button>

                  {['Draft', 'Rejected'].includes(ev.status) && (
                    <>
                      <Link to={`/organizer/edit/${ev._id}`} className="btn-secondary text-xs">
                        <Edit3 className="h-3.5 w-3.5" /> Edit
                      </Link>
                      <button
                        type="button"
                        disabled={actionId === ev._id}
                        onClick={() => handleSubmitForApproval(ev._id)}
                        className="btn-primary text-xs"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {actionId === ev._id ? 'Submitting...' : 'Submit for Approval'}
                      </button>
                    </>
                  )}

                  {ev.status === 'Approved' && (
                    <button
                      type="button"
                      disabled={actionId === ev._id}
                      onClick={() => handleMarkCompleted(ev._id)}
                      className="btn-primary text-xs"
                    >
                      <CheckCircle className="h-3.5 w-3.5" />
                      {actionId === ev._id
                        ? 'Completing...'
                        : 'Mark Completed & Issue Certificates'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={regModal.open}
        onClose={() => setRegModal({ open: false, title: '', rows: [] })}
        title={`Registered Students — ${regModal.title}`}
        maxWidth="max-w-2xl"
      >
        {regModal.rows.length === 0 ? (
          <p className="text-sm text-slate-500">No active registrations yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Student ID</th>
                  <th className="py-2 pr-3">Department</th>
                  <th className="py-2">Email</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {regModal.rows.map((r) => (
                  <tr key={r._id}>
                    <td className="py-2 pr-3 font-medium text-slate-900">{r.student?.name}</td>
                    <td className="py-2 pr-3 text-slate-600">{r.student?.studentId || '—'}</td>
                    <td className="py-2 pr-3 text-slate-600">{r.student?.department || '—'}</td>
                    <td className="py-2 text-slate-600">{r.student?.email}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
}

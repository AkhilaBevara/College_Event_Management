import { useEffect, useState } from 'react';
import { eventApi } from '../../api/services';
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
import { CheckCircle2, CheckSquare, MapPin, XCircle } from 'lucide-react';

export default function AdminApprovalPage() {
  const [tab, setTab] = useState('pending');
  const [pending, setPending] = useState([]);
  const [allEvents, setAllEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  const [reviewModal, setReviewModal] = useState({ open: false, event: null, status: 'Approved' });
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [pRes, aRes] = await Promise.all([
        eventApi.pending(),
        eventApi.list({ limit: 50 }),
      ]);
      setPending(pRes.data?.data || []);
      setAllEvents(aRes.data?.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load approval queue'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openReview = (event, status) => {
    setReviewModal({ open: true, event, status });
    setComment('');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewModal.event) return;
    setSubmitting(true);
    try {
      await eventApi.review(reviewModal.event._id, {
        status: reviewModal.status,
        comment,
      });
      toast.success(`Event ${reviewModal.status.toLowerCase()}!`);
      setReviewModal({ open: false, event: null, status: 'Approved' });
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to review event'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Spinner label="Loading approval queue..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Event Approval Queue</h2>
          <p className="text-sm text-slate-500">
            Review club event submissions, verify venue slots, and approve or reject with feedback
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('pending')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              tab === 'pending'
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600'
            }`}
          >
            Pending Queue ({pending.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              tab === 'all'
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600'
            }`}
          >
            All Events ({allEvents.length})
          </button>
        </div>
      </div>

      {tab === 'pending' ? (
        pending.length === 0 ? (
          <EmptyState
            icon={CheckSquare}
            title="Approval queue is clear!"
            description="All submitted events have been reviewed."
          />
        ) : (
          <div className="space-y-4">
            {pending.map((ev) => (
              <div key={ev._id} className="card p-5">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={ev.status} />
                      <CategoryBadge category={ev.category} />
                      <span className="text-xs font-medium text-indigo-600">
                        {ev.organizer?.clubName || ev.organizer?.name}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">{ev.title}</h3>
                    <p className="text-sm text-slate-600">{ev.description}</p>
                    <p className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span>{formatDateTime(ev.startDate)} – {formatDateTime(ev.endDate)}</span>
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-indigo-600" />
                        {ev.venue?.name} (Cap: {ev.capacity}/{ev.venue?.capacity})
                      </span>
                      <span>Fee: {ev.fee > 0 ? `$${ev.fee}` : 'Free'}</span>
                    </p>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => openReview(ev, 'Approved')}
                      className="btn-primary text-xs"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => openReview(ev, 'Rejected')}
                      className="btn-danger text-xs"
                    >
                      <XCircle className="h-4 w-4" /> Reject
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="card overflow-x-auto p-5">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-4">Event</th>
                <th className="py-2 pr-4">Organizer</th>
                <th className="py-2 pr-4">Venue</th>
                <th className="py-2 pr-4">Start</th>
                <th className="py-2 pr-4">Regs</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allEvents.map((ev) => (
                <tr key={ev._id}>
                  <td className="py-3 pr-4 font-medium text-slate-900">{ev.title}</td>
                  <td className="py-3 pr-4 text-slate-600">
                    {ev.organizer?.clubName || ev.organizer?.name}
                  </td>
                  <td className="py-3 pr-4 text-slate-600">{ev.venue?.name}</td>
                  <td className="py-3 pr-4 text-xs text-slate-500">
                    {formatDateTime(ev.startDate)}
                  </td>
                  <td className="py-3 pr-4 text-slate-600">
                    {ev.registeredCount}/{ev.capacity}
                  </td>
                  <td className="py-3">
                    <StatusBadge status={ev.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={reviewModal.open}
        onClose={() => setReviewModal({ open: false, event: null, status: 'Approved' })}
        title={`${reviewModal.status === 'Approved' ? 'Approve' : 'Reject'} Event`}
      >
        <form onSubmit={handleReviewSubmit} className="space-y-4">
          <p className="text-sm text-slate-600">
            You are about to mark <strong>{reviewModal.event?.title}</strong> as{' '}
            <strong>{reviewModal.status}</strong>. An email notification will be sent to the organizer.
          </p>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Admin Comment {reviewModal.status === 'Rejected' ? '(Recommended)' : '(Optional)'}
            </label>
            <textarea
              rows={3}
              required={reviewModal.status === 'Rejected'}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Add review notes or instructions..."
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReviewModal({ open: false, event: null, status: 'Approved' })}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={reviewModal.status === 'Approved' ? 'btn-primary' : 'btn-danger'}
            >
              {submitting ? 'Saving...' : `Confirm ${reviewModal.status}`}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

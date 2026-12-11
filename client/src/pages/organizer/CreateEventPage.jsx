import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { busApi, eventApi, venueApi } from '../../api/services';
import { getErrorMessage } from '../../api/client';
import { Spinner } from '../../components/UI';
import toast from 'react-hot-toast';
import { CheckCircle2, AlertTriangle } from 'lucide-react';

const CATEGORIES = ['Technical', 'Cultural', 'Sports', 'Workshop', 'Seminar', 'Hackathon', 'Other'];

function toLocalInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export default function CreateEventPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [venues, setVenues] = useState([]);
  const [busRoutes, setBusRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [availability, setAvailability] = useState(null);
  const [bannerFile, setBannerFile] = useState(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Technical',
    bannerUrl: '',
    startDate: '',
    endDate: '',
    registrationDeadline: '',
    venue: '',
    capacity: 50,
    fee: 0,
    busRoutes: [],
  });

  useEffect(() => {
    (async () => {
      try {
        const [vRes, bRes] = await Promise.all([
          venueApi.list({ activeOnly: true }),
          busApi.list({ activeOnly: true }),
        ]);
        const vList = vRes.data?.data || [];
        setVenues(vList);
        setBusRoutes(bRes.data?.data || []);

        if (isEdit) {
          const evRes = await eventApi.getById(id);
          const ev = evRes.data?.data;
          setForm({
            title: ev.title || '',
            description: ev.description || '',
            category: ev.category || 'Technical',
            bannerUrl: ev.bannerImage || '',
            startDate: toLocalInput(ev.startDate),
            endDate: toLocalInput(ev.endDate),
            registrationDeadline: toLocalInput(ev.registrationDeadline),
            venue: ev.venue?._id || '',
            capacity: ev.capacity || 50,
            fee: ev.fee || 0,
            busRoutes: (ev.busRoutes || []).map((r) => r._id || r),
          });
        } else if (vList.length > 0) {
          setForm((prev) => ({ ...prev, venue: vList[0]._id }));
        }
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load form dependencies'));
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isEdit]);

  const checkSlot = async () => {
    if (!form.venue || !form.startDate || !form.endDate) {
      toast.error('Select venue, start date, and end date first');
      return;
    }
    try {
      const res = await venueApi.checkAvailability({
        venueId: form.venue,
        startDate: new Date(form.startDate).toISOString(),
        endDate: new Date(form.endDate).toISOString(),
        ...(isEdit ? { excludeEventId: id } : {}),
      });
      setAvailability(res.data?.data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Availability check failed'));
    }
  };

  const toggleBusRoute = (routeId) => {
    setForm((prev) => ({
      ...prev,
      busRoutes: prev.busRoutes.includes(routeId)
        ? prev.busRoutes.filter((r) => r !== routeId)
        : [...prev.busRoutes, routeId],
    }));
  };

  const handleSave = async (submitForApproval) => {
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('category', form.category);
      fd.append('startDate', new Date(form.startDate).toISOString());
      fd.append('endDate', new Date(form.endDate).toISOString());
      fd.append('registrationDeadline', new Date(form.registrationDeadline).toISOString());
      fd.append('venue', form.venue);
      fd.append('capacity', form.capacity);
      fd.append('fee', form.fee);
      fd.append('busRoutes', JSON.stringify(form.busRoutes));
      if (bannerFile) {
        fd.append('bannerImage', bannerFile);
      } else if (form.bannerUrl) {
        fd.append('bannerUrl', form.bannerUrl);
      }
      if (!isEdit) {
        fd.append('submitForApproval', String(submitForApproval));
      }

      if (isEdit) {
        await eventApi.update(id, fd);
        if (submitForApproval) {
          await eventApi.submit(id);
          toast.success('Event updated and submitted for approval');
        } else {
          toast.success('Event updated');
        }
      } else {
        const res = await eventApi.create(fd);
        toast.success(res.data?.message || 'Event saved');
      }

      navigate('/organizer');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save event'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Spinner label="Loading event editor..." />;

  const selectedVenue = venues.find((v) => v._id === form.venue);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          {isEdit ? 'Edit Event' : 'Create New Event'}
        </h2>
        <p className="text-sm text-slate-500">
          Pick a venue and time slot — double-booking overlaps are automatically prevented
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSave(true);
        }}
        className="card space-y-5 p-6"
      >
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
            Event Title
          </label>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g., Cloud Native Workshop 2026"
            className="input-field"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
            Description
          </label>
          <textarea
            rows={4}
            required
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe agenda, speakers, prerequisites, and highlights..."
            className="input-field"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Category
            </label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="input-field"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Capacity {selectedVenue ? `(Max ${selectedVenue.capacity})` : ''}
            </label>
            <input
              type="number"
              min={1}
              max={selectedVenue?.capacity || 5000}
              required
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Fee ($0 for free)
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={form.fee}
              onChange={(e) => setForm({ ...form, fee: e.target.value })}
              className="input-field"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Start Date & Time
            </label>
            <input
              type="datetime-local"
              required
              value={form.startDate}
              onChange={(e) => {
                setAvailability(null);
                setForm({ ...form, startDate: e.target.value });
              }}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              End Date & Time
            </label>
            <input
              type="datetime-local"
              required
              value={form.endDate}
              onChange={(e) => {
                setAvailability(null);
                setForm({ ...form, endDate: e.target.value });
              }}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Registration Deadline
            </label>
            <input
              type="datetime-local"
              required
              value={form.registrationDeadline}
              onChange={(e) => setForm({ ...form, registrationDeadline: e.target.value })}
              className="input-field"
            />
          </div>
        </div>

        {/* Venue & Overlap Check */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                Venue
              </label>
              <select
                required
                value={form.venue}
                onChange={(e) => {
                  setAvailability(null);
                  setForm({ ...form, venue: e.target.value });
                }}
                className="input-field"
              >
                {venues.map((v) => (
                  <option key={v._id} value={v._id}>
                    {v.name} — {v.building} (Cap: {v.capacity})
                  </option>
                ))}
              </select>
            </div>
            <button type="button" onClick={checkSlot} className="btn-secondary shrink-0">
              Check Venue Slot
            </button>
          </div>

          {availability && (
            <div
              className={`mt-3 flex items-center gap-2 rounded-lg p-2.5 text-xs font-medium ${
                availability.available
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-rose-50 text-rose-700'
              }`}
            >
              {availability.available ? (
                <>
                  <CheckCircle2 className="h-4 w-4" /> Venue slot is available!
                </>
              ) : (
                <>
                  <AlertTriangle className="h-4 w-4" />
                  Conflicts with: {availability.conflicts.map((c) => c.title).join(', ')}
                </>
              )}
            </div>
          )}
        </div>

        {/* Banner upload or URL */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Upload Banner Image (Optional)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setBannerFile(e.target.files?.[0] || null)}
              className="input-field text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Or Banner Image URL
            </label>
            <input
              type="url"
              value={form.bannerUrl}
              onChange={(e) => setForm({ ...form, bannerUrl: e.target.value })}
              placeholder="https://..."
              className="input-field"
            />
          </div>
        </div>

        {/* Linked Bus Routes */}
        {busRoutes.length > 0 && (
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase text-slate-600">
              Link Shuttle / Bus Routes
            </label>
            <div className="flex flex-wrap gap-2">
              {busRoutes.map((r) => {
                const active = form.busRoutes.includes(r._id);
                return (
                  <button
                    key={r._id}
                    type="button"
                    onClick={() => toggleBusRoute(r._id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {r.routeName} ({r.totalSeats} seats)
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleSave(false)}
            className="btn-secondary"
          >
            Save as Draft
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Saving...' : 'Submit for Admin Approval'}
          </button>
        </div>
      </form>
    </div>
  );
}

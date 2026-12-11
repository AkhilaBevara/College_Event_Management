import { useEffect, useState } from 'react';
import { accommodationApi, eventApi } from '../../api/services';
import { getErrorMessage } from '../../api/client';
import { EmptyState, Modal, Spinner, StatusBadge, formatDate } from '../../components/UI';
import toast from 'react-hot-toast';
import { Hotel, MapPin } from 'lucide-react';

export default function StudentAccommodationPage() {
  const [accommodations, setAccommodations] = useState([]);
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedAcc, setSelectedAcc] = useState(null);
  const [form, setForm] = useState({
    eventId: '',
    roomType: '',
    checkInDate: '',
    checkOutDate: '',
    guests: 1,
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [aRes, eRes, bRes] = await Promise.all([
        accommodationApi.list({ availableOnly: true }),
        eventApi.list({ limit: 50 }),
        accommodationApi.myBookings(),
      ]);
      setAccommodations(aRes.data?.data || []);
      setEvents(eRes.data?.data || []);
      setBookings(bRes.data?.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load accommodations'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openBookingModal = (acc) => {
    setSelectedAcc(acc);
    setForm({
      eventId: events[0]?._id || '',
      roomType: acc.roomTypes?.[0]?.type || '',
      checkInDate: '',
      checkOutDate: '',
      guests: 1,
      notes: '',
    });
  };

  const handleBook = async (e) => {
    e.preventDefault();
    if (!selectedAcc) return;
    setSubmitting(true);
    try {
      await accommodationApi.book({
        accommodationId: selectedAcc._id,
        ...form,
        guests: Number(form.guests),
      });
      toast.success('Accommodation booking requested!');
      setSelectedAcc(null);
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to book accommodation'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id) => {
    try {
      await accommodationApi.updateStatus(id, 'Cancelled');
      toast.success('Booking cancelled');
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to cancel booking'));
    }
  };

  if (loading) return <Spinner label="Loading campus accommodations..." />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Campus Accommodation</h2>
        <p className="text-sm text-slate-500">
          Book guest house or hostel stays for multi-day college events
        </p>
      </div>

      {accommodations.length === 0 ? (
        <EmptyState icon={Hotel} title="No accommodations available" description="No campus stays are listed right now." />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {accommodations.map((acc) => (
            <div key={acc._id} className="card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{acc.name}</h3>
                    {acc.address && (
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3.5 w-3.5" /> {acc.address}
                      </p>
                    )}
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                    From ${acc.pricePerNight}/night
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-600">{acc.description}</p>

                <div className="mt-4 space-y-2 rounded-lg bg-slate-50 p-3">
                  <p className="text-xs font-semibold uppercase text-slate-500">Room Options</p>
                  {acc.roomTypes.map((rt) => (
                    <div key={rt.type} className="flex items-center justify-between text-xs text-slate-700">
                      <span>
                        <strong>{rt.type}</strong> ({rt.totalRooms} rooms · {rt.capacityPerRoom} guests/room)
                      </span>
                      <span className="font-semibold text-indigo-600">${rt.pricePerNight}/night</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => openBookingModal(acc)}
                className="btn-primary mt-4 w-full"
              >
                Book Stay
              </button>
            </div>
          ))}
        </div>
      )}

      {/* My Bookings */}
      <div className="card p-5">
        <h3 className="mb-4 text-lg font-bold text-slate-900">My Accommodation Bookings</h3>
        {bookings.length === 0 ? (
          <p className="text-sm text-slate-500">No accommodation bookings yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Property</th>
                  <th className="py-2 pr-4">Event</th>
                  <th className="py-2 pr-4">Room Type</th>
                  <th className="py-2 pr-4">Dates</th>
                  <th className="py-2 pr-4">Guests</th>
                  <th className="py-2 pr-4">Total</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b._id}>
                    <td className="py-3 pr-4 font-medium text-slate-900">{b.accommodation?.name}</td>
                    <td className="py-3 pr-4 text-slate-600">{b.event?.title}</td>
                    <td className="py-3 pr-4 text-slate-600">{b.roomType}</td>
                    <td className="py-3 pr-4 text-xs text-slate-600">
                      {formatDate(b.checkInDate)} → {formatDate(b.checkOutDate)}
                    </td>
                    <td className="py-3 pr-4">{b.guests}</td>
                    <td className="py-3 pr-4 font-semibold">${b.totalPrice}</td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="py-3">
                      {b.status !== 'Cancelled' && (
                        <button
                          type="button"
                          onClick={() => handleCancel(b._id)}
                          className="text-xs font-semibold text-rose-600 hover:underline"
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Booking Modal */}
      <Modal
        open={Boolean(selectedAcc)}
        onClose={() => setSelectedAcc(null)}
        title={`Book Stay at ${selectedAcc?.name || ''}`}
      >
        {selectedAcc && (
          <form onSubmit={handleBook} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                Event
              </label>
              <select
                required
                value={form.eventId}
                onChange={(e) => setForm({ ...form, eventId: e.target.value })}
                className="input-field"
              >
                <option value="">Select Approved Event</option>
                {events.map((ev) => (
                  <option key={ev._id} value={ev._id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Room Type
                </label>
                <select
                  required
                  value={form.roomType}
                  onChange={(e) => setForm({ ...form, roomType: e.target.value })}
                  className="input-field"
                >
                  {selectedAcc.roomTypes.map((rt) => (
                    <option key={rt.type} value={rt.type}>
                      {rt.type} (${rt.pricePerNight}/night)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Guests
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={form.guests}
                  onChange={(e) => setForm({ ...form, guests: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Check-In Date
                </label>
                <input
                  type="date"
                  required
                  value={form.checkInDate}
                  onChange={(e) => setForm({ ...form, checkInDate: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Check-Out Date
                </label>
                <input
                  type="date"
                  required
                  value={form.checkOutDate}
                  onChange={(e) => setForm({ ...form, checkOutDate: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                Notes (Optional)
              </label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Arrival time or special requests"
                className="input-field"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedAcc(null)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? 'Booking...' : 'Submit Booking Request'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { accommodationApi } from '../../api/services';
import { getErrorMessage } from '../../api/client';
import { Modal, Spinner, StatusBadge, formatDate } from '../../components/UI';
import toast from 'react-hot-toast';
import { Hotel, Plus, Trash2 } from 'lucide-react';

export default function AdminAccommodationsPage() {
  const [accommodations, setAccommodations] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('properties');
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    name: '',
    address: '',
    description: '',
    roomTypes: [{ type: 'Twin Sharing', capacityPerRoom: 2, totalRooms: 10, pricePerNight: 25 }],
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [aRes, bRes] = await Promise.all([
        accommodationApi.list(),
        accommodationApi.allBookings(),
      ]);
      setAccommodations(aRes.data?.data || []);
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

  const handleRoomTypeChange = (idx, field, val) => {
    const next = [...form.roomTypes];
    next[idx] = { ...next[idx], [field]: val };
    setForm({ ...form, roomTypes: next });
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await accommodationApi.create({
        ...form,
        roomTypes: form.roomTypes.map((rt) => ({
          type: rt.type,
          capacityPerRoom: Number(rt.capacityPerRoom),
          totalRooms: Number(rt.totalRooms),
          pricePerNight: Number(rt.pricePerNight),
        })),
      });
      toast.success('Accommodation added');
      setModalOpen(false);
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to create accommodation'));
    }
  };

  const handleDelete = async (id) => {
    try {
      await accommodationApi.remove(id);
      toast.success('Accommodation deleted');
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete accommodation'));
    }
  };

  const handleStatusChange = async (bookingId, status) => {
    try {
      await accommodationApi.updateStatus(bookingId, status);
      toast.success(`Booking marked ${status}`);
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update status'));
    }
  };

  if (loading) return <Spinner label="Loading accommodations..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Campus Accommodation Management</h2>
          <p className="text-sm text-slate-500">
            Manage guest houses, room capacities, and student booking requests
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('properties')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              tab === 'properties'
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600'
            }`}
          >
            Properties ({accommodations.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('bookings')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              tab === 'bookings'
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600'
            }`}
          >
            Bookings ({bookings.length})
          </button>
          <button type="button" onClick={() => setModalOpen(true)} className="btn-primary text-xs">
            <Plus className="h-4 w-4" /> Add Property
          </button>
        </div>
      </div>

      {tab === 'properties' ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {accommodations.map((acc) => (
            <div key={acc._id} className="card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between">
                  <span className="inline-flex items-center gap-2 font-bold text-slate-900">
                    <Hotel className="h-4 w-4 text-indigo-600" /> {acc.name}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold">
                    Total Cap: {acc.totalCapacity}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">{acc.address}</p>
                <p className="mt-2 text-sm text-slate-600">{acc.description}</p>
                <div className="mt-3 space-y-1.5 rounded-lg bg-slate-50 p-3 text-xs">
                  {acc.roomTypes.map((rt) => (
                    <div key={rt.type} className="flex justify-between text-slate-700">
                      <span>
                        {rt.type} ({rt.totalRooms} × {rt.capacityPerRoom})
                      </span>
                      <span className="font-semibold">${rt.pricePerNight}/night</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex justify-end border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => handleDelete(acc._id)}
                  className="btn-danger text-xs"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card overflow-x-auto p-5">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-4">Student</th>
                <th className="py-2 pr-4">Property</th>
                <th className="py-2 pr-4">Room & Guests</th>
                <th className="py-2 pr-4">Dates</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((b) => (
                <tr key={b._id}>
                  <td className="py-3 pr-4">
                    <p className="font-medium text-slate-900">{b.student?.name}</p>
                    <p className="text-xs text-slate-400">{b.student?.email}</p>
                  </td>
                  <td className="py-3 pr-4 text-slate-700">
                    {b.accommodation?.name}
                    <div className="text-xs text-slate-400">{b.event?.title}</div>
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-600">
                    {b.roomType} ({b.guests} guests)
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-600">
                    {formatDate(b.checkInDate)} → {formatDate(b.checkOutDate)}
                  </td>
                  <td className="py-3 pr-4">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="py-3">
                    <div className="flex gap-2">
                      {b.status === 'Pending' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(b._id, 'Confirmed')}
                          className="text-xs font-semibold text-emerald-600 hover:underline"
                        >
                          Confirm
                        </button>
                      )}
                      {b.status !== 'Cancelled' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(b._id, 'Cancelled')}
                          className="text-xs font-semibold text-rose-600 hover:underline"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Accommodation">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">Name</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Address
            </label>
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Description
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-field"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase text-slate-600">Room Types</label>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    roomTypes: [
                      ...form.roomTypes,
                      { type: '', capacityPerRoom: 2, totalRooms: 5, pricePerNight: 20 },
                    ],
                  })
                }
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                + Add Room Type
              </button>
            </div>
            {form.roomTypes.map((rt, idx) => (
              <div key={idx} className="grid grid-cols-4 gap-2">
                <input
                  required
                  placeholder="Type"
                  value={rt.type}
                  onChange={(e) => handleRoomTypeChange(idx, 'type', e.target.value)}
                  className="input-field col-span-1 text-xs"
                />
                <input
                  type="number"
                  min={1}
                  required
                  placeholder="Cap/Rm"
                  value={rt.capacityPerRoom}
                  onChange={(e) => handleRoomTypeChange(idx, 'capacityPerRoom', e.target.value)}
                  className="input-field text-xs"
                />
                <input
                  type="number"
                  min={1}
                  required
                  placeholder="Rooms"
                  value={rt.totalRooms}
                  onChange={(e) => handleRoomTypeChange(idx, 'totalRooms', e.target.value)}
                  className="input-field text-xs"
                />
                <input
                  type="number"
                  min={0}
                  required
                  placeholder="$/night"
                  value={rt.pricePerNight}
                  onChange={(e) => handleRoomTypeChange(idx, 'pricePerNight', e.target.value)}
                  className="input-field text-xs"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Create Property
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

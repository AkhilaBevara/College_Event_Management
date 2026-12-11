import { useEffect, useState } from 'react';
import { busApi } from '../../api/services';
import { getErrorMessage } from '../../api/client';
import { Modal, Spinner } from '../../components/UI';
import toast from 'react-hot-toast';
import { Bus, Plus, Trash2 } from 'lucide-react';

export default function AdminBusesPage() {
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    routeName: '',
    vehicleNumber: '',
    driverName: '',
    driverPhone: '',
    totalSeats: 40,
    stops: [{ name: '', timing: '' }],
  });

  const loadRoutes = async () => {
    setLoading(true);
    try {
      const res = await busApi.list();
      setRoutes(res.data?.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load bus routes'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoutes();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      routeName: '',
      vehicleNumber: '',
      driverName: '',
      driverPhone: '',
      totalSeats: 40,
      stops: [{ name: '', timing: '' }],
    });
    setModalOpen(true);
  };

  const openEdit = (r) => {
    setEditing(r);
    setForm({
      routeName: r.routeName,
      vehicleNumber: r.vehicleNumber,
      driverName: r.driverName || '',
      driverPhone: r.driverPhone || '',
      totalSeats: r.totalSeats,
      stops: r.stops?.length ? r.stops : [{ name: '', timing: '' }],
    });
    setModalOpen(true);
  };

  const handleStopChange = (idx, field, val) => {
    const next = [...form.stops];
    next[idx] = { ...next[idx], [field]: val };
    setForm({ ...form, stops: next });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        totalSeats: Number(form.totalSeats),
        stops: form.stops.filter((s) => s.name.trim() && s.timing.trim()),
      };
      if (editing) {
        await busApi.update(editing._id, payload);
        toast.success('Bus route updated');
      } else {
        await busApi.create(payload);
        toast.success('Bus route created');
      }
      setModalOpen(false);
      await loadRoutes();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save bus route'));
    }
  };

  const handleDelete = async (id) => {
    try {
      await busApi.remove(id);
      toast.success('Bus route deleted');
      await loadRoutes();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete route'));
    }
  };

  if (loading) return <Spinner label="Loading bus routes..." />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Shuttle & Bus Routes</h2>
          <p className="text-sm text-slate-500">Manage routes, vehicles, seats, and stop timings</p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Route
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {routes.map((r) => (
          <div key={r._id} className="card flex flex-col justify-between p-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-bold text-slate-900">
                  <Bus className="h-4 w-4 text-indigo-600" /> {r.routeName}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  {r.vehicleNumber}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Seats: {r.totalSeats} {r.driverName ? `· Driver: ${r.driverName}` : ''}
              </p>
              <div className="mt-3 space-y-1.5 rounded-lg bg-slate-50 p-3 text-xs">
                {r.stops.map((s, idx) => (
                  <div key={idx} className="flex justify-between text-slate-700">
                    <span>{s.name}</span>
                    <span className="font-medium text-slate-500">{s.timing}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button type="button" onClick={() => openEdit(r)} className="btn-secondary text-xs">
                Edit
              </button>
              <button
                type="button"
                onClick={() => handleDelete(r._id)}
                className="btn-danger text-xs"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Bus Route' : 'Create Bus Route'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                Route Name
              </label>
              <input
                required
                value={form.routeName}
                onChange={(e) => setForm({ ...form, routeName: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                Vehicle No.
              </label>
              <input
                required
                value={form.vehicleNumber}
                onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                Seats
              </label>
              <input
                type="number"
                min={1}
                required
                value={form.totalSeats}
                onChange={(e) => setForm({ ...form, totalSeats: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                Driver
              </label>
              <input
                value={form.driverName}
                onChange={(e) => setForm({ ...form, driverName: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                Phone
              </label>
              <input
                value={form.driverPhone}
                onChange={(e) => setForm({ ...form, driverPhone: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase text-slate-600">
                Stops & Timings
              </label>
              <button
                type="button"
                onClick={() =>
                  setForm({ ...form, stops: [...form.stops, { name: '', timing: '' }] })
                }
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                + Add Stop
              </button>
            </div>
            {form.stops.map((s, idx) => (
              <div key={idx} className="flex gap-2">
                <input
                  required
                  placeholder="Stop name"
                  value={s.name}
                  onChange={(e) => handleStopChange(idx, 'name', e.target.value)}
                  className="input-field"
                />
                <input
                  required
                  placeholder="08:15 AM"
                  value={s.timing}
                  onChange={(e) => handleStopChange(idx, 'timing', e.target.value)}
                  className="input-field w-32"
                />
                {form.stops.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, stops: form.stops.filter((_, i) => i !== idx) })
                    }
                    className="btn-secondary px-2 text-rose-600"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Route
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

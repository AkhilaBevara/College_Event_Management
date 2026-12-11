import { useEffect, useState } from 'react';
import { venueApi } from '../../api/services';
import { getErrorMessage } from '../../api/client';
import { Modal, Spinner } from '../../components/UI';
import toast from 'react-hot-toast';
import { Building2, Plus, Trash2 } from 'lucide-react';

export default function AdminVenuesPage() {
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    building: '',
    capacity: 100,
    facilities: '',
    description: '',
  });

  const loadVenues = async () => {
    setLoading(true);
    try {
      const res = await venueApi.list();
      setVenues(res.data?.data || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load venues'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVenues();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', building: '', capacity: 100, facilities: '', description: '' });
    setModalOpen(true);
  };

  const openEdit = (v) => {
    setEditing(v);
    setForm({
      name: v.name,
      building: v.building || '',
      capacity: v.capacity,
      facilities: (v.facilities || []).join(', '),
      description: v.description || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, capacity: Number(form.capacity) };
      if (editing) {
        await venueApi.update(editing._id, payload);
        toast.success('Venue updated');
      } else {
        await venueApi.create(payload);
        toast.success('Venue created');
      }
      setModalOpen(false);
      await loadVenues();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save venue'));
    }
  };

  const handleDelete = async (id) => {
    try {
      await venueApi.remove(id);
      toast.success('Venue deleted');
      await loadVenues();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete venue'));
    }
  };

  if (loading) return <Spinner label="Loading venues..." />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Campus Venues</h2>
          <p className="text-sm text-slate-500">Manage auditoriums, labs, and facilities</p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Venue
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {venues.map((v) => (
          <div key={v._id} className="card flex flex-col justify-between p-5">
            <div>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">{v.name}</h3>
                    <p className="text-xs text-slate-500">{v.building}</p>
                  </div>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  Cap: {v.capacity}
                </span>
              </div>
              <p className="mt-2 text-sm text-slate-600">{v.description}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {(v.facilities || []).map((f) => (
                  <span
                    key={f}
                    className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600"
                  >
                    {f}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button type="button" onClick={() => openEdit(v)} className="btn-secondary text-xs">
                Edit
              </button>
              <button
                type="button"
                onClick={() => handleDelete(v._id)}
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
        title={editing ? 'Edit Venue' : 'Create Venue'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">Name</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                Building
              </label>
              <input
                value={form.building}
                onChange={(e) => setForm({ ...form, building: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                Capacity
              </label>
              <input
                type="number"
                min={1}
                required
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Facilities (comma-separated)
            </label>
            <input
              value={form.facilities}
              onChange={(e) => setForm({ ...form, facilities: e.target.value })}
              placeholder="Projector, Sound System, AC"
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
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Venue
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { busApi, eventApi } from '../../api/services';
import { getErrorMessage } from '../../api/client';
import { EmptyState, Spinner, StatusBadge, formatDateTime } from '../../components/UI';
import toast from 'react-hot-toast';
import { Bus, Clock, MapPin } from 'lucide-react';

export default function StudentBusesPage() {
  const [routes, setRoutes] = useState([]);
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState('');
  const [selectedStopByRoute, setSelectedStopByRoute] = useState({});
  const [bookingRouteId, setBookingRouteId] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [rRes, eRes, bRes] = await Promise.all([
        busApi.list({ activeOnly: true }),
        eventApi.list({ limit: 50 }),
        busApi.myBookings(),
      ]);
      const evList = eRes.data?.data || [];
      setRoutes(rRes.data?.data || []);
      setEvents(evList);
      setBookings(bRes.data?.data || []);
      if (evList.length > 0 && !selectedEvent) {
        setSelectedEvent(evList[0]._id);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load shuttle routes'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleBookSeat = async (route) => {
    if (!selectedEvent) {
      toast.error('Please select an event first');
      return;
    }
    const stop = selectedStopByRoute[route._id] || route.stops[0]?.name;
    if (!stop) {
      toast.error('Please select a boarding stop');
      return;
    }
    setBookingRouteId(route._id);
    try {
      const res = await busApi.book(route._id, {
        eventId: selectedEvent,
        boardingStop: stop,
      });
      toast.success(res.data?.message || 'Seat reserved!');
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not reserve seat'));
    } finally {
      setBookingRouteId(null);
    }
  };

  const handleCancel = async (bookingId) => {
    try {
      await busApi.cancelBooking(bookingId);
      toast.success('Seat reservation cancelled');
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to cancel reservation'));
    }
  };

  if (loading) return <Spinner label="Loading shuttle routes..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Campus Bus & Shuttle Routes</h2>
          <p className="text-sm text-slate-500">
            View route stops, timings, and reserve a shuttle seat for an event
          </p>
        </div>

        <div className="w-full sm:w-72">
          <select
            value={selectedEvent}
            onChange={(e) => setSelectedEvent(e.target.value)}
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
      </div>

      {routes.length === 0 ? (
        <EmptyState icon={Bus} title="No active shuttle routes" description="Check back later for campus shuttle schedules." />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {routes.map((route) => (
            <div key={route._id} className="card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-900">{route.routeName}</h3>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                    {route.vehicleNumber}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Total Seats: {route.totalSeats} {route.driverName ? `· Driver: ${route.driverName}` : ''}
                </p>

                <div className="mt-4 space-y-2 rounded-lg bg-slate-50 p-3">
                  <p className="text-xs font-semibold uppercase text-slate-500">Stops & Timings</p>
                  {route.stops.map((s, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs text-slate-700">
                      <span className="flex items-center gap-1.5">
                        <MapPin className="h-3 w-3 text-indigo-600" /> {s.name}
                      </span>
                      <span className="flex items-center gap-1 font-medium text-slate-500">
                        <Clock className="h-3 w-3" /> {s.timing}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                <select
                  value={selectedStopByRoute[route._id] || route.stops[0]?.name || ''}
                  onChange={(e) =>
                    setSelectedStopByRoute({ ...selectedStopByRoute, [route._id]: e.target.value })
                  }
                  className="input-field text-xs"
                >
                  {route.stops.map((s) => (
                    <option key={s.name} value={s.name}>
                      Board at: {s.name} ({s.timing})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={bookingRouteId === route._id || !selectedEvent}
                  onClick={() => handleBookSeat(route)}
                  className="btn-primary w-full"
                >
                  {bookingRouteId === route._id ? 'Reserving...' : 'Reserve Seat for Selected Event'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* My Bus Bookings */}
      <div className="card p-5">
        <h3 className="mb-4 text-lg font-bold text-slate-900">My Shuttle Reservations</h3>
        {bookings.length === 0 ? (
          <p className="text-sm text-slate-500">You have not reserved any shuttle seats yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Route</th>
                  <th className="py-2 pr-4">Event</th>
                  <th className="py-2 pr-4">Boarding Stop</th>
                  <th className="py-2 pr-4">Seat</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b._id}>
                    <td className="py-3 pr-4 font-medium text-slate-900">
                      {b.route?.routeName} ({b.route?.vehicleNumber})
                    </td>
                    <td className="py-3 pr-4 text-slate-600">
                      {b.event?.title}
                      <div className="text-xs text-slate-400">{formatDateTime(b.event?.startDate)}</div>
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{b.boardingStop}</td>
                    <td className="py-3 pr-4 font-semibold text-indigo-600">#{b.seatNumber}</td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="py-3">
                      {b.status === 'Reserved' && (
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
    </div>
  );
}

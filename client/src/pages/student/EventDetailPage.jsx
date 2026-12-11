import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  busApi,
  eventApi,
  feedbackApi,
  registrationApi,
} from '../../api/services';
import { getErrorMessage, resolveAssetUrl } from '../../api/client';
import { CategoryBadge, Spinner, StatusBadge, formatDateTime } from '../../components/UI';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Bus,
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  Star,
  Ticket,
  Users,
} from 'lucide-react';

export default function EventDetailPage() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [myTicket, setMyTicket] = useState(null);
  const [busRoutes, setBusRoutes] = useState([]);
  const [feedbackData, setFeedbackData] = useState({ reviews: [], summary: { averageRating: 0, totalReviews: 0 } });
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);

  const [selectedRouteId, setSelectedRouteId] = useState('');
  const [boardingStop, setBoardingStop] = useState('');
  const [bookingBus, setBookingBus] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [evRes, ticketsRes, fbRes] = await Promise.all([
        eventApi.getById(id),
        registrationApi.myTickets(),
        feedbackApi.forEvent(id),
      ]);
      const evData = evRes.data?.data;
      setEvent(evData);

      const ticket = (ticketsRes.data?.data || []).find(
        (t) => t.event?._id === id && t.status === 'Registered'
      );
      setMyTicket(ticket || null);
      setFeedbackData(fbRes.data?.data || { reviews: [], summary: { averageRating: 0, totalReviews: 0 } });

      if (evData?.status === 'Approved') {
        const busRes = await busApi.eventAvailability(id);
        setBusRoutes(busRes.data?.data || []);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load event details'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleRegister = async () => {
    setRegistering(true);
    try {
      await registrationApi.register(id);
      toast.success('Registered! Your QR ticket has been generated.');
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Registration failed'));
    } finally {
      setRegistering(false);
    }
  };

  const handleBookBus = async (e) => {
    e.preventDefault();
    if (!selectedRouteId || !boardingStop) return;
    setBookingBus(true);
    try {
      const res = await busApi.book(selectedRouteId, { eventId: id, boardingStop });
      toast.success(res.data?.message || 'Shuttle seat reserved!');
      setSelectedRouteId('');
      setBoardingStop('');
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to reserve shuttle seat'));
    } finally {
      setBookingBus(false);
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    setSubmittingFeedback(true);
    try {
      await feedbackApi.submit(id, { rating, comment });
      toast.success('Feedback submitted!');
      setComment('');
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to submit feedback'));
    } finally {
      setSubmittingFeedback(false);
    }
  };

  if (loading) return <Spinner label="Loading event details..." />;
  if (!event) return <p className="text-slate-600">Event not found.</p>;

  const deadlinePassed = new Date() > new Date(event.registrationDeadline);
  const isFull = event.registeredCount >= event.capacity;
  const activeRoute = busRoutes.find((r) => r._id === selectedRouteId);

  return (
    <div className="space-y-6">
      <Link
        to="/student"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-500"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Events
      </Link>

      {/* Hero Card */}
      <div className="card overflow-hidden">
        {event.bannerImage && (
          <div className="h-64 w-full bg-slate-200">
            <img
              src={resolveAssetUrl(event.bannerImage)}
              alt={event.title}
              className="h-full w-full object-cover"
            />
          </div>
        )}
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <CategoryBadge category={event.category} />
            <StatusBadge status={event.status} />
            <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-semibold text-slate-700">
              {event.fee > 0 ? `Fee: $${event.fee}` : 'Free Entry'}
            </span>
          </div>

          <div className="mt-4 flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
            <div className="max-w-2xl space-y-3">
              <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{event.title}</h1>
              <p className="text-sm font-medium text-indigo-600">
                Organized by {event.organizer?.clubName || event.organizer?.name}
              </p>
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {event.description}
              </p>
            </div>

            <div className="w-full shrink-0 rounded-xl border border-slate-200 bg-slate-50 p-5 lg:w-80">
              <div className="space-y-3 text-sm text-slate-700">
                <p className="flex items-start gap-2.5">
                  <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                  <span>
                    <strong>Starts:</strong> {formatDateTime(event.startDate)}
                    <br />
                    <strong>Ends:</strong> {formatDateTime(event.endDate)}
                  </span>
                </p>
                <p className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                  <span>
                    <strong>Deadline:</strong> {formatDateTime(event.registrationDeadline)}
                  </span>
                </p>
                <p className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                  <span>
                    <strong>{event.venue?.name}</strong>
                    {event.venue?.building ? ` · ${event.venue.building}` : ''}
                  </span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Users className="h-4 w-4 shrink-0 text-indigo-600" />
                  <span>
                    {event.registeredCount} / {event.capacity} seats filled
                  </span>
                </p>
              </div>

              <div className="mt-5">
                {myTicket ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-2.5 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" /> You are registered!
                    </div>
                    <Link to="/student/tickets" className="btn-primary w-full">
                      <Ticket className="h-4 w-4" /> View QR Ticket
                    </Link>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={registering || deadlinePassed || isFull || event.status !== 'Approved'}
                    onClick={handleRegister}
                    className="btn-primary w-full py-2.5"
                  >
                    {registering
                      ? 'Registering...'
                      : deadlinePassed
                        ? 'Registration Closed'
                        : isFull
                          ? 'Event Full'
                          : 'Register & Get QR Ticket'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bus Shuttle Reservation */}
      {event.status === 'Approved' && busRoutes.length > 0 && (
        <div className="card p-6">
          <div className="mb-4 flex items-center gap-2">
            <Bus className="h-5 w-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900">Reserve Event Shuttle Seat</h2>
          </div>
          <form onSubmit={handleBookBus} className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <select
              value={selectedRouteId}
              onChange={(e) => {
                setSelectedRouteId(e.target.value);
                setBoardingStop('');
              }}
              className="input-field"
              required
            >
              <option value="">Select Bus Route</option>
              {busRoutes.map((r) => (
                <option key={r._id} value={r._id} disabled={r.availableSeats <= 0}>
                  {r.routeName} ({r.availableSeats}/{r.totalSeats} seats left)
                </option>
              ))}
            </select>

            <select
              value={boardingStop}
              onChange={(e) => setBoardingStop(e.target.value)}
              className="input-field"
              disabled={!activeRoute}
              required
            >
              <option value="">Select Boarding Stop</option>
              {(activeRoute?.stops || []).map((s) => (
                <option key={s.name} value={s.name}>
                  {s.name} ({s.timing})
                </option>
              ))}
            </select>

            <button type="submit" disabled={bookingBus} className="btn-primary">
              {bookingBus ? 'Reserving...' : 'Reserve Shuttle Seat'}
            </button>
          </form>
        </div>
      )}

      {/* Feedback & Ratings */}
      <div className="card p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">Student Feedback & Ratings</h2>
          <div className="flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-700">
            <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
            <span>{feedbackData.summary.averageRating || 'No ratings'}</span>
            <span className="text-xs font-normal text-amber-600">
              ({feedbackData.summary.totalReviews} reviews)
            </span>
          </div>
        </div>

        {myTicket?.attended && (
          <form
            onSubmit={handleFeedbackSubmit}
            className="mb-6 space-y-3 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4"
          >
            <p className="text-sm font-semibold text-slate-800">
              You attended this event — share your rating:
            </p>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-1 transition hover:scale-110"
                >
                  <Star
                    className={`h-6 w-6 ${
                      star <= rating
                        ? 'fill-amber-400 text-amber-500'
                        : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <textarea
              required
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write your feedback about the session, venue, or organization..."
              className="input-field"
            />
            <button type="submit" disabled={submittingFeedback} className="btn-primary">
              {submittingFeedback ? 'Submitting...' : 'Submit Feedback'}
            </button>
          </form>
        )}

        {feedbackData.reviews.length === 0 ? (
          <p className="text-sm text-slate-500">No feedback submitted yet for this event.</p>
        ) : (
          <div className="space-y-3">
            {feedbackData.reviews.map((rev) => (
              <div key={rev._id} className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-900">
                    {rev.student?.name}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      {rev.student?.department ? `· ${rev.student.department}` : ''}
                    </span>
                  </p>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                    {rev.rating}/5
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-slate-600">{rev.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const BusRoute = require('../models/BusRoute');
const BusBooking = require('../models/BusBooking');
const Event = require('../models/Event');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

// GET /api/buses
const listBusRoutes = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.activeOnly === 'true') filter.isActive = true;
  const routes = await BusRoute.find(filter).sort({ routeName: 1 });
  return sendSuccess(res, { message: 'Bus routes fetched', data: routes });
});

// POST /api/buses (Admin)
const createBusRoute = asyncHandler(async (req, res) => {
  const { routeName, vehicleNumber, driverName, driverPhone, totalSeats, stops, isActive } =
    req.body;

  const route = await BusRoute.create({
    routeName,
    vehicleNumber,
    driverName: driverName || '',
    driverPhone: driverPhone || '',
    totalSeats: Number(totalSeats),
    stops: stops.map((s, idx) => ({
      name: s.name,
      timing: s.timing,
      order: s.order !== undefined ? Number(s.order) : idx + 1,
    })),
    isActive: isActive !== undefined ? Boolean(isActive) : true,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Bus route created successfully',
    data: route,
  });
});

// PATCH /api/buses/:id (Admin)
const updateBusRoute = asyncHandler(async (req, res) => {
  const route = await BusRoute.findById(req.params.id);
  if (!route) throw new ApiError(404, 'Bus route not found');

  const fields = ['routeName', 'vehicleNumber', 'driverName', 'driverPhone', 'isActive'];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) route[f] = req.body[f];
  });
  if (req.body.totalSeats !== undefined) route.totalSeats = Number(req.body.totalSeats);
  if (Array.isArray(req.body.stops) && req.body.stops.length > 0) {
    route.stops = req.body.stops.map((s, idx) => ({
      name: s.name,
      timing: s.timing,
      order: s.order !== undefined ? Number(s.order) : idx + 1,
    }));
  }

  await route.save();
  return sendSuccess(res, { message: 'Bus route updated', data: route });
});

// DELETE /api/buses/:id (Admin)
const deleteBusRoute = asyncHandler(async (req, res) => {
  const activeBookings = await BusBooking.countDocuments({
    route: req.params.id,
    status: 'Reserved',
  });
  if (activeBookings > 0) {
    throw new ApiError(400, 'Cannot delete bus route with active seat reservations');
  }
  const route = await BusRoute.findByIdAndDelete(req.params.id);
  if (!route) throw new ApiError(404, 'Bus route not found');
  return sendSuccess(res, { message: 'Bus route deleted' });
});

// POST /api/buses/:routeId/book (Student)
const bookBusSeat = asyncHandler(async (req, res) => {
  const { routeId } = req.params;
  const { eventId, boardingStop } = req.body;

  const [route, event] = await Promise.all([
    BusRoute.findById(routeId),
    Event.findById(eventId),
  ]);

  if (!route || !route.isActive) throw new ApiError(404, 'Bus route not found or inactive');
  if (!event || event.status !== 'Approved') {
    throw new ApiError(400, 'Event must be approved to reserve a shuttle seat');
  }

  if (
    Array.isArray(event.busRoutes) &&
    event.busRoutes.length > 0 &&
    !event.busRoutes.some((id) => String(id) === String(routeId))
  ) {
    throw new ApiError(400, 'Selected bus route is not linked to this event');
  }

  const validStop = route.stops.some(
    (s) => s.name.toLowerCase() === String(boardingStop).trim().toLowerCase()
  );
  if (!validStop) {
    throw new ApiError(400, 'Invalid boarding stop for this route');
  }

  const existing = await BusBooking.findOne({
    route: routeId,
    event: eventId,
    student: req.user._id,
    status: 'Reserved',
  });
  if (existing) {
    throw new ApiError(409, 'You already have a seat reserved on this route for this event');
  }

  const activeBookings = await BusBooking.find({
    route: routeId,
    event: eventId,
    status: 'Reserved',
  }).select('seatNumber');

  if (activeBookings.length >= route.totalSeats) {
    throw new ApiError(400, 'All seats on this shuttle for the event are full');
  }

  const takenSeats = new Set(activeBookings.map((b) => b.seatNumber));
  let nextSeat = 1;
  while (takenSeats.has(nextSeat) && nextSeat <= route.totalSeats) {
    nextSeat += 1;
  }

  const booking = await BusBooking.create({
    route: routeId,
    event: eventId,
    student: req.user._id,
    boardingStop,
    seatNumber: nextSeat,
    status: 'Reserved',
  });

  const populated = await BusBooking.findById(booking._id)
    .populate('route', 'routeName vehicleNumber stops')
    .populate('event', 'title startDate');

  return sendSuccess(res, {
    statusCode: 201,
    message: `Seat #${nextSeat} reserved successfully`,
    data: populated,
  });
});

// GET /api/buses/bookings/my (Student)
const getMyBusBookings = asyncHandler(async (req, res) => {
  const bookings = await BusBooking.find({ student: req.user._id })
    .populate('route', 'routeName vehicleNumber driverName driverPhone stops')
    .populate('event', 'title startDate venue')
    .sort({ createdAt: -1 });

  return sendSuccess(res, { message: 'Bus bookings fetched', data: bookings });
});

// PATCH /api/buses/bookings/:id/cancel (Student)
const cancelBusBooking = asyncHandler(async (req, res) => {
  const booking = await BusBooking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Bus booking not found');

  if (String(booking.student) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to cancel this booking');
  }
  if (booking.status === 'Cancelled') {
    throw new ApiError(400, 'Bus booking is already cancelled');
  }

  booking.status = 'Cancelled';
  await booking.save();
  return sendSuccess(res, { message: 'Bus seat reservation cancelled', data: booking });
});

// GET /api/buses/event/:eventId/availability
const getRouteAvailabilityForEvent = asyncHandler(async (req, res) => {
  const { eventId } = req.params;
  const event = await Event.findById(eventId).populate('busRoutes');
  if (!event) throw new ApiError(404, 'Event not found');

  const routes =
    event.busRoutes && event.busRoutes.length > 0
      ? event.busRoutes
      : await BusRoute.find({ isActive: true });

  const counts = await BusBooking.aggregate([
    { $match: { event: event._id, status: 'Reserved' } },
    { $group: { _id: '$route', reservedSeats: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.reservedSeats]));

  const data = routes.map((r) => {
    const reservedSeats = countMap.get(String(r._id)) || 0;
    return {
      ...r.toObject(),
      reservedSeats,
      availableSeats: Math.max(0, r.totalSeats - reservedSeats),
    };
  });

  return sendSuccess(res, { message: 'Route availability fetched', data });
});

module.exports = {
  listBusRoutes,
  createBusRoute,
  updateBusRoute,
  deleteBusRoute,
  bookBusSeat,
  getMyBusBookings,
  cancelBusBooking,
  getRouteAvailabilityForEvent,
};

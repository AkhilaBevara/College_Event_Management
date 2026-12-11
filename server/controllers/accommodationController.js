const Accommodation = require('../models/Accommodation');
const AccommodationBooking = require('../models/AccommodationBooking');
const Event = require('../models/Event');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

// GET /api/accommodations
const listAccommodations = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.availableOnly === 'true') filter.isAvailable = true;
  const accommodations = await Accommodation.find(filter).sort({ name: 1 });
  return sendSuccess(res, { message: 'Accommodations fetched', data: accommodations });
});

// POST /api/accommodations (Admin)
const createAccommodation = asyncHandler(async (req, res) => {
  const { name, address, description, roomTypes, isAvailable } = req.body;

  const computedTotalCapacity = roomTypes.reduce(
    (sum, rt) => sum + Number(rt.capacityPerRoom) * Number(rt.totalRooms),
    0
  );
  const minPrice = Math.min(...roomTypes.map((rt) => Number(rt.pricePerNight)));

  const accommodation = await Accommodation.create({
    name,
    address: address || '',
    description: description || '',
    roomTypes: roomTypes.map((rt) => ({
      type: rt.type,
      capacityPerRoom: Number(rt.capacityPerRoom),
      totalRooms: Number(rt.totalRooms),
      pricePerNight: Number(rt.pricePerNight),
    })),
    totalCapacity: Number(req.body.totalCapacity) || computedTotalCapacity,
    pricePerNight:
      req.body.pricePerNight !== undefined ? Number(req.body.pricePerNight) : minPrice,
    isAvailable: isAvailable !== undefined ? Boolean(isAvailable) : true,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Accommodation created successfully',
    data: accommodation,
  });
});

// PATCH /api/accommodations/:id (Admin)
const updateAccommodation = asyncHandler(async (req, res) => {
  const acc = await Accommodation.findById(req.params.id);
  if (!acc) throw new ApiError(404, 'Accommodation not found');

  const fields = ['name', 'address', 'description', 'isAvailable'];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) acc[f] = req.body[f];
  });

  if (Array.isArray(req.body.roomTypes) && req.body.roomTypes.length > 0) {
    acc.roomTypes = req.body.roomTypes.map((rt) => ({
      type: rt.type,
      capacityPerRoom: Number(rt.capacityPerRoom),
      totalRooms: Number(rt.totalRooms),
      pricePerNight: Number(rt.pricePerNight),
    }));
    acc.totalCapacity =
      Number(req.body.totalCapacity) ||
      acc.roomTypes.reduce((sum, rt) => sum + rt.capacityPerRoom * rt.totalRooms, 0);
    acc.pricePerNight =
      req.body.pricePerNight !== undefined
        ? Number(req.body.pricePerNight)
        : Math.min(...acc.roomTypes.map((rt) => rt.pricePerNight));
  } else {
    if (req.body.totalCapacity !== undefined) acc.totalCapacity = Number(req.body.totalCapacity);
    if (req.body.pricePerNight !== undefined) acc.pricePerNight = Number(req.body.pricePerNight);
  }

  await acc.save();
  return sendSuccess(res, { message: 'Accommodation updated', data: acc });
});

// DELETE /api/accommodations/:id (Admin)
const deleteAccommodation = asyncHandler(async (req, res) => {
  const activeBookings = await AccommodationBooking.countDocuments({
    accommodation: req.params.id,
    status: { $in: ['Pending', 'Confirmed'] },
  });
  if (activeBookings > 0) {
    throw new ApiError(400, 'Cannot delete accommodation with active bookings');
  }
  const acc = await Accommodation.findByIdAndDelete(req.params.id);
  if (!acc) throw new ApiError(404, 'Accommodation not found');
  return sendSuccess(res, { message: 'Accommodation deleted' });
});

// POST /api/accommodations/bookings (Student)
const createBooking = asyncHandler(async (req, res) => {
  const { accommodationId, eventId, roomType, checkInDate, checkOutDate, guests, notes } =
    req.body;

  const inDate = new Date(checkInDate);
  const outDate = new Date(checkOutDate);
  if (Number.isNaN(inDate.getTime()) || Number.isNaN(outDate.getTime()) || outDate <= inDate) {
    throw new ApiError(400, 'Check-out date must be after check-in date');
  }

  const [acc, event] = await Promise.all([
    Accommodation.findById(accommodationId),
    Event.findById(eventId),
  ]);

  if (!acc || !acc.isAvailable) {
    throw new ApiError(404, 'Accommodation not found or currently unavailable');
  }
  if (!event || event.status !== 'Approved') {
    throw new ApiError(400, 'Accommodation can only be booked for approved events');
  }

  const matchedRoom = acc.roomTypes.find(
    (rt) => rt.type.toLowerCase() === String(roomType).trim().toLowerCase()
  );
  if (!matchedRoom) {
    throw new ApiError(400, `Room type "${roomType}" is not offered at ${acc.name}`);
  }

  const guestCount = Number(guests);
  const roomTypeMaxCapacity = matchedRoom.totalRooms * matchedRoom.capacityPerRoom;

  // Check overlapping active bookings for the same accommodation & room type
  const overlapping = await AccommodationBooking.aggregate([
    {
      $match: {
        accommodation: acc._id,
        roomType: matchedRoom.type,
        status: { $in: ['Pending', 'Confirmed'] },
        checkInDate: { $lt: outDate },
        checkOutDate: { $gt: inDate },
      },
    },
    {
      $group: {
        _id: null,
        totalGuestsBooked: { $sum: '$guests' },
      },
    },
  ]);

  const bookedGuests = overlapping[0]?.totalGuestsBooked || 0;
  if (bookedGuests + guestCount > roomTypeMaxCapacity) {
    const remaining = Math.max(0, roomTypeMaxCapacity - bookedGuests);
    throw new ApiError(
      400,
      `Overbooking prevented: only ${remaining} guest spot(s) left for ${matchedRoom.type} in selected dates`
    );
  }

  const nights = Math.max(1, Math.ceil((outDate - inDate) / (1000 * 60 * 60 * 24)));
  const roomsNeeded = Math.ceil(guestCount / matchedRoom.capacityPerRoom);
  const totalPrice = nights * roomsNeeded * matchedRoom.pricePerNight;

  const booking = await AccommodationBooking.create({
    accommodation: acc._id,
    event: event._id,
    student: req.user._id,
    roomType: matchedRoom.type,
    checkInDate: inDate,
    checkOutDate: outDate,
    guests: guestCount,
    totalPrice,
    status: 'Pending',
    notes: notes || '',
  });

  const populated = await AccommodationBooking.findById(booking._id)
    .populate('accommodation', 'name address')
    .populate('event', 'title startDate');

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Accommodation booking requested (Pending confirmation)',
    data: populated,
  });
});

// GET /api/accommodations/bookings/my (Student)
const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await AccommodationBooking.find({ student: req.user._id })
    .populate('accommodation', 'name address roomTypes')
    .populate('event', 'title startDate')
    .sort({ createdAt: -1 });

  return sendSuccess(res, { message: 'Accommodation bookings fetched', data: bookings });
});

// GET /api/accommodations/bookings (Admin)
const listAllBookings = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status && ['Pending', 'Confirmed', 'Cancelled'].includes(req.query.status)) {
    filter.status = req.query.status;
  }
  const bookings = await AccommodationBooking.find(filter)
    .populate('accommodation', 'name address')
    .populate('event', 'title startDate')
    .populate('student', 'name email studentId phone')
    .sort({ createdAt: -1 });

  return sendSuccess(res, { message: 'All accommodation bookings fetched', data: bookings });
});

// PATCH /api/accommodations/bookings/:id/status (Admin confirms/cancels; Student cancels own)
const updateBookingStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['Pending', 'Confirmed', 'Cancelled'].includes(status)) {
    throw new ApiError(400, 'Invalid booking status');
  }

  const booking = await AccommodationBooking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found');

  if (req.user.role !== 'admin') {
    if (String(booking.student) !== String(req.user._id)) {
      throw new ApiError(403, 'Not authorized to update this booking');
    }
    if (status !== 'Cancelled') {
      throw new ApiError(403, 'Students can only cancel their own bookings');
    }
  }

  booking.status = status;
  await booking.save();
  return sendSuccess(res, {
    message: `Booking marked as ${status}`,
    data: booking,
  });
});

module.exports = {
  listAccommodations,
  createAccommodation,
  updateAccommodation,
  deleteAccommodation,
  createBooking,
  getMyBookings,
  listAllBookings,
  updateBookingStatus,
};

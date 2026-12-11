const Event = require('../models/Event');
const Venue = require('../models/Venue');
const Registration = require('../models/Registration');
const Attendance = require('../models/Attendance');
const Certificate = require('../models/Certificate');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { generateCertificatePdf } = require('../utils/certificate');
const { sendEventReviewNotification } = require('../utils/mailer');

const CATEGORY_COLORS = {
  Technical: '#2563eb',
  Cultural: '#db2777',
  Sports: '#16a34a',
  Workshop: '#d97706',
  Seminar: '#7c3aed',
  Hackathon: '#0891b2',
  Other: '#475569',
};

async function ensureNoVenueOverlap({ venueId, startDate, endDate, excludeEventId = null }) {
  const query = {
    venue: venueId,
    status: { $in: ['Pending', 'Approved'] },
    startDate: { $lt: endDate },
    endDate: { $gt: startDate },
  };
  if (excludeEventId) {
    query._id = { $ne: excludeEventId };
  }
  const conflict = await Event.findOne(query).select('title startDate endDate status');
  if (conflict) {
    throw new ApiError(
      409,
      `Venue double-booking detected: overlaps with "${conflict.title}" (${conflict.status})`
    );
  }
}

function parseBusRoutes(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return String(raw)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
}

// POST /api/events (Organizer)
const createEvent = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    category,
    startDate,
    endDate,
    venue,
    capacity,
    fee,
    registrationDeadline,
    busRoutes,
    submitForApproval,
    bannerUrl,
  } = req.body;

  const start = new Date(startDate);
  const end = new Date(endDate);
  const deadline = new Date(registrationDeadline);

  if (end <= start) {
    throw new ApiError(400, 'End date/time must be after start date/time');
  }
  if (deadline > start) {
    throw new ApiError(400, 'Registration deadline must be on or before the event start time');
  }

  const venueDoc = await Venue.findById(venue);
  if (!venueDoc || !venueDoc.isActive) {
    throw new ApiError(404, 'Selected venue not found or inactive');
  }

  const parsedCapacity = Number(capacity);
  if (parsedCapacity > venueDoc.capacity) {
    throw new ApiError(
      400,
      `Event capacity (${parsedCapacity}) exceeds venue capacity (${venueDoc.capacity})`
    );
  }

  await ensureNoVenueOverlap({ venueId: venueDoc._id, startDate: start, endDate: end });

  const bannerImage = req.file
    ? `/uploads/banners/${req.file.filename}`
    : bannerUrl || '';

  const initialStatus =
    submitForApproval === true || submitForApproval === 'true' ? 'Pending' : 'Draft';

  const event = await Event.create({
    title,
    description,
    category,
    bannerImage,
    startDate: start,
    endDate: end,
    venue: venueDoc._id,
    capacity: parsedCapacity,
    fee: Number(fee) || 0,
    registrationDeadline: deadline,
    organizer: req.user._id,
    busRoutes: parseBusRoutes(busRoutes),
    status: initialStatus,
  });

  const populated = await Event.findById(event._id)
    .populate('venue', 'name building capacity facilities')
    .populate('organizer', 'name email clubName')
    .populate('busRoutes', 'routeName vehicleNumber totalSeats stops');

  return sendSuccess(res, {
    statusCode: 201,
    message:
      initialStatus === 'Pending'
        ? 'Event created and submitted for admin approval'
        : 'Event saved as draft',
    data: populated,
  });
});

// GET /api/events
const listEvents = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
  const filter = {};

  const role = req.user?.role;
  const mineOnly = req.query.mine === 'true';

  if (role === 'admin' && !mineOnly) {
    if (req.query.status && Event.STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }
  } else if (role === 'organizer' && mineOnly) {
    filter.organizer = req.user._id;
    if (req.query.status && Event.STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }
  } else {
    // Students and public discovery only see Approved events
    filter.status = 'Approved';
  }

  if (req.query.category && Event.CATEGORIES.includes(req.query.category)) {
    filter.category = req.query.category;
  }

  if (req.query.venue) {
    filter.venue = req.query.venue;
  }

  if (req.query.feeType === 'free') {
    filter.fee = 0;
  } else if (req.query.feeType === 'paid') {
    filter.fee = { $gt: 0 };
  }

  if (req.query.dateFrom || req.query.dateTo) {
    filter.startDate = {};
    if (req.query.dateFrom) filter.startDate.$gte = new Date(req.query.dateFrom);
    if (req.query.dateTo) filter.startDate.$lte = new Date(req.query.dateTo);
  }

  if (req.query.search && req.query.search.trim()) {
    const regex = new RegExp(req.query.search.trim(), 'i');
    filter.$or = [{ title: regex }, { description: regex }];
  }

  const [events, total] = await Promise.all([
    Event.find(filter)
      .populate('venue', 'name building capacity facilities')
      .populate('organizer', 'name email clubName')
      .populate('busRoutes', 'routeName vehicleNumber totalSeats stops')
      .sort({ startDate: 1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Event.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    message: 'Events fetched',
    data: events,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  });
});

// GET /api/events/pending (Admin)
const listPendingEvents = asyncHandler(async (_req, res) => {
  const events = await Event.find({ status: 'Pending' })
    .populate('venue', 'name building capacity facilities')
    .populate('organizer', 'name email clubName department')
    .populate('busRoutes', 'routeName vehicleNumber totalSeats')
    .sort({ createdAt: 1 });

  return sendSuccess(res, {
    message: 'Pending approval queue fetched',
    data: events,
  });
});

// GET /api/events/calendar
const getCalendarEvents = asyncHandler(async (_req, res) => {
  const events = await Event.find({ status: 'Approved' })
    .populate('venue', 'name building')
    .populate('organizer', 'name clubName')
    .sort({ startDate: 1 });

  const calendarItems = events.map((ev) => ({
    id: ev._id,
    title: ev.title,
    start: ev.startDate,
    end: ev.endDate,
    backgroundColor: CATEGORY_COLORS[ev.category] || CATEGORY_COLORS.Other,
    borderColor: CATEGORY_COLORS[ev.category] || CATEGORY_COLORS.Other,
    extendedProps: {
      category: ev.category,
      venue: ev.venue?.name || 'TBA',
      building: ev.venue?.building || '',
      fee: ev.fee,
      capacity: ev.capacity,
      registeredCount: ev.registeredCount,
      organizer: ev.organizer?.clubName || ev.organizer?.name || '',
    },
  }));

  return sendSuccess(res, {
    message: 'Calendar events fetched',
    data: calendarItems,
  });
});

// GET /api/events/:id
const getEventById = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id)
    .populate('venue', 'name building capacity facilities')
    .populate('organizer', 'name email clubName department')
    .populate('busRoutes', 'routeName vehicleNumber totalSeats stops');

  if (!event) throw new ApiError(404, 'Event not found');

  const isPrivileged =
    req.user &&
    (req.user.role === 'admin' ||
      (req.user.role === 'organizer' &&
        String(event.organizer._id) === String(req.user._id)));

  if (!isPrivileged && event.status !== 'Approved') {
    // Allow students who registered for this event to still view its details (e.g. Completed event for feedback/certificates)
    const hasReg = req.user
      ? await Registration.exists({ event: event._id, student: req.user._id })
      : false;
    if (!hasReg) {
      throw new ApiError(403, 'This event is not publicly available');
    }
  }

  return sendSuccess(res, { message: 'Event fetched', data: event });
});

// PATCH /api/events/:id (Organizer edits own Draft/Rejected event, or Admin)
const updateEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw new ApiError(404, 'Event not found');

  if (
    req.user.role !== 'admin' &&
    String(event.organizer) !== String(req.user._id)
  ) {
    throw new ApiError(403, 'You can only update your own events');
  }

  if (req.user.role !== 'admin' && !['Draft', 'Rejected'].includes(event.status)) {
    throw new ApiError(400, 'Only Draft or Rejected events can be edited');
  }

  const nextStart = req.body.startDate ? new Date(req.body.startDate) : event.startDate;
  const nextEnd = req.body.endDate ? new Date(req.body.endDate) : event.endDate;
  const nextDeadline = req.body.registrationDeadline
    ? new Date(req.body.registrationDeadline)
    : event.registrationDeadline;
  const nextVenue = req.body.venue || event.venue;
  const nextCapacity =
    req.body.capacity !== undefined ? Number(req.body.capacity) : event.capacity;

  if (nextEnd <= nextStart) {
    throw new ApiError(400, 'End date/time must be after start date/time');
  }
  if (nextDeadline > nextStart) {
    throw new ApiError(400, 'Registration deadline must be on or before start time');
  }

  const venueDoc = await Venue.findById(nextVenue);
  if (!venueDoc) throw new ApiError(404, 'Venue not found');
  if (nextCapacity > venueDoc.capacity) {
    throw new ApiError(
      400,
      `Event capacity (${nextCapacity}) exceeds venue capacity (${venueDoc.capacity})`
    );
  }

  await ensureNoVenueOverlap({
    venueId: venueDoc._id,
    startDate: nextStart,
    endDate: nextEnd,
    excludeEventId: event._id,
  });

  const updatableFields = ['title', 'description', 'category', 'fee'];
  updatableFields.forEach((field) => {
    if (req.body[field] !== undefined) event[field] = req.body[field];
  });

  event.startDate = nextStart;
  event.endDate = nextEnd;
  event.registrationDeadline = nextDeadline;
  event.venue = venueDoc._id;
  event.capacity = nextCapacity;
  if (req.body.busRoutes !== undefined) {
    event.busRoutes = parseBusRoutes(req.body.busRoutes);
  }
  if (req.file) {
    event.bannerImage = `/uploads/banners/${req.file.filename}`;
  } else if (req.body.bannerUrl !== undefined) {
    event.bannerImage = req.body.bannerUrl;
  }

  await event.save();
  const updated = await Event.findById(event._id)
    .populate('venue', 'name building capacity facilities')
    .populate('organizer', 'name email clubName')
    .populate('busRoutes', 'routeName vehicleNumber totalSeats stops');

  return sendSuccess(res, { message: 'Event updated successfully', data: updated });
});

// PATCH /api/events/:id/submit (Organizer moves Draft/Rejected -> Pending)
const submitEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw new ApiError(404, 'Event not found');

  if (String(event.organizer) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'You can only submit your own events');
  }
  if (!['Draft', 'Rejected'].includes(event.status)) {
    throw new ApiError(400, `Cannot submit event with status "${event.status}"`);
  }

  await ensureNoVenueOverlap({
    venueId: event.venue,
    startDate: event.startDate,
    endDate: event.endDate,
    excludeEventId: event._id,
  });

  event.status = 'Pending';
  event.adminComment = '';
  await event.save();

  return sendSuccess(res, { message: 'Event submitted for approval', data: event });
});

// PATCH /api/events/:id/review (Admin approves or rejects Pending event)
const reviewEvent = asyncHandler(async (req, res) => {
  const { status, comment } = req.body;
  if (!['Approved', 'Rejected'].includes(status)) {
    throw new ApiError(400, 'Review status must be Approved or Rejected');
  }

  const event = await Event.findById(req.params.id).populate('organizer', 'name email');
  if (!event) throw new ApiError(404, 'Event not found');

  if (event.status !== 'Pending') {
    throw new ApiError(400, 'Only Pending events can be reviewed');
  }

  if (status === 'Approved') {
    await ensureNoVenueOverlap({
      venueId: event.venue,
      startDate: event.startDate,
      endDate: event.endDate,
      excludeEventId: event._id,
    });
  }

  event.status = status;
  event.adminComment = comment || '';
  event.reviewedBy = req.user._id;
  event.reviewedAt = new Date();
  await event.save();

  await sendEventReviewNotification({
    organizer: event.organizer,
    event,
    status,
    comment: event.adminComment,
  });

  return sendSuccess(res, {
    message: `Event ${status.toLowerCase()} successfully`,
    data: event,
  });
});

// PATCH /api/events/:id/complete (Organizer/Admin marks Approved event Completed & auto-generates certificates)
const completeEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id)
    .populate('venue', 'name')
    .populate('organizer', 'name clubName');
  if (!event) throw new ApiError(404, 'Event not found');

  if (
    req.user.role !== 'admin' &&
    String(event.organizer._id) !== String(req.user._id)
  ) {
    throw new ApiError(403, 'Not authorized to complete this event');
  }

  if (event.status !== 'Approved') {
    throw new ApiError(400, 'Only Approved events can be marked as Completed');
  }

  event.status = 'Completed';
  await event.save();

  const attendances = await Attendance.find({ event: event._id }).populate(
    'student',
    'name studentId department email'
  );

  let generatedCount = 0;
  for (const att of attendances) {
    if (!att.student) continue;
    const existing = await Certificate.findOne({
      event: event._id,
      student: att.student._id,
    });
    if (existing) continue;

    const certNumber = `CEM-${String(event._id).slice(-6).toUpperCase()}-${String(
      att.student._id
    )
      .slice(-6)
      .toUpperCase()}`;

    const pdfInfo = await generateCertificatePdf({
      certificateNumber: certNumber,
      studentName: att.student.name,
      studentId: att.student.studentId,
      department: att.student.department,
      eventTitle: event.title,
      eventCategory: event.category,
      eventDate: event.startDate,
      venueName: event.venue?.name || '',
      organizerName: event.organizer?.clubName || event.organizer?.name || 'Organizer',
    });

    await Certificate.create({
      event: event._id,
      student: att.student._id,
      certificateNumber: certNumber,
      filePath: pdfInfo.relativePath,
    });
    generatedCount += 1;
  }

  return sendSuccess(res, {
    message: `Event marked Completed. Generated ${generatedCount} certificate(s).`,
    data: { event, generatedCount },
  });
});

module.exports = {
  createEvent,
  listEvents,
  listPendingEvents,
  getCalendarEvents,
  getEventById,
  updateEvent,
  submitEvent,
  reviewEvent,
  completeEvent,
};

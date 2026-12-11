const Registration = require('../models/Registration');
const Attendance = require('../models/Attendance');
const Event = require('../models/Event');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { verifyRegistrationToken } = require('../utils/qr');

// POST /api/attendance/scan (Organizer / Admin)
const scanQrAttendance = asyncHandler(async (req, res) => {
  const { qrToken, eventId } = req.body;

  const registrationId = verifyRegistrationToken(qrToken);
  if (!registrationId) {
    throw new ApiError(400, 'Invalid or tampered QR ticket');
  }

  const registration = await Registration.findById(registrationId)
    .populate('event')
    .populate('student', 'name email studentId department');

  if (!registration || registration.status !== 'Registered') {
    throw new ApiError(400, 'Ticket is invalid or has been cancelled');
  }

  const event = registration.event;
  if (!event) {
    throw new ApiError(404, 'Associated event not found');
  }

  if (eventId && String(event._id) !== String(eventId)) {
    throw new ApiError(
      400,
      `Ticket belongs to "${event.title}", not the selected event`
    );
  }

  if (
    req.user.role !== 'admin' &&
    String(event.organizer) !== String(req.user._id)
  ) {
    throw new ApiError(403, 'You are not authorized to scan tickets for this event');
  }

  if (event.status !== 'Approved') {
    throw new ApiError(
      400,
      `Attendance can only be marked for Approved events (current status: ${event.status})`
    );
  }

  const existing = await Attendance.findOne({
    event: event._id,
    student: registration.student._id,
  });

  if (existing) {
    throw new ApiError(
      409,
      `Duplicate scan: ${registration.student.name} has already been checked in`
    );
  }

  const attendance = await Attendance.create({
    event: event._id,
    registration: registration._id,
    student: registration.student._id,
    markedBy: req.user._id,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: `Attendance marked for ${registration.student.name}`,
    data: {
      attendance,
      student: registration.student,
      event: { _id: event._id, title: event.title },
    },
  });
});

// GET /api/attendance/event/:eventId (Organizer / Admin)
const getEventAttendance = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.eventId);
  if (!event) throw new ApiError(404, 'Event not found');

  if (
    req.user.role !== 'admin' &&
    String(event.organizer) !== String(req.user._id)
  ) {
    throw new ApiError(403, 'Not authorized to view attendance for this event');
  }

  const [records, registeredCount] = await Promise.all([
    Attendance.find({ event: event._id })
      .populate('student', 'name email studentId department')
      .populate('markedBy', 'name')
      .sort({ markedAt: -1 }),
    Registration.countDocuments({ event: event._id, status: 'Registered' }),
  ]);

  return sendSuccess(res, {
    message: 'Event attendance fetched',
    data: {
      records,
      totalRegistered: registeredCount,
      totalAttended: records.length,
    },
  });
});

module.exports = {
  scanQrAttendance,
  getEventAttendance,
};

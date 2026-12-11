const mongoose = require('mongoose');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const Attendance = require('../models/Attendance');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { generateTicketQr } = require('../utils/qr');
const { sendRegistrationConfirmation } = require('../utils/mailer');

// POST /api/registrations/:eventId (Student)
const registerForEvent = asyncHandler(async (req, res) => {
  const { eventId } = req.params;
  const studentId = req.user._id;

  const event = await Event.findById(eventId);
  if (!event) throw new ApiError(404, 'Event not found');

  if (event.status !== 'Approved') {
    throw new ApiError(400, 'Registrations are only open for approved events');
  }

  if (new Date() > new Date(event.registrationDeadline)) {
    throw new ApiError(400, 'Registration deadline has passed');
  }

  const existing = await Registration.findOne({ event: eventId, student: studentId });
  if (existing && existing.status === 'Registered') {
    throw new ApiError(409, 'You are already registered for this event');
  }

  // Atomic capacity check and increment
  const updatedEvent = await Event.findOneAndUpdate(
    {
      _id: eventId,
      status: 'Approved',
      $expr: { $lt: ['$registeredCount', '$capacity'] },
    },
    { $inc: { registeredCount: 1 } },
    { new: true }
  );

  if (!updatedEvent) {
    throw new ApiError(400, 'Event has reached maximum capacity');
  }

  let registration;
  try {
    if (existing && existing.status === 'Cancelled') {
      const { qrToken, qrDataUrl } = await generateTicketQr(existing._id);
      existing.status = 'Registered';
      existing.qrToken = qrToken;
      existing.qrDataUrl = qrDataUrl;
      existing.feePaid = updatedEvent.fee;
      existing.registeredAt = new Date();
      existing.cancelledAt = null;
      registration = await existing.save();
    } else {
      const regId = new mongoose.Types.ObjectId();
      const { qrToken, qrDataUrl } = await generateTicketQr(regId);
      registration = await Registration.create({
        _id: regId,
        event: eventId,
        student: studentId,
        status: 'Registered',
        qrToken,
        qrDataUrl,
        feePaid: updatedEvent.fee,
      });
    }
  } catch (err) {
    // Roll back count increment if registration persistence fails
    await Event.findByIdAndUpdate(eventId, { $inc: { registeredCount: -1 } });
    throw err;
  }

  await sendRegistrationConfirmation({
    student: req.user,
    event: updatedEvent,
    registrationId: registration._id,
  });

  const populated = await Registration.findById(registration._id).populate({
    path: 'event',
    populate: { path: 'venue', select: 'name building' },
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Registered successfully! Your QR ticket is ready.',
    data: populated,
  });
});

// GET /api/registrations/my (Student)
const getMyTickets = asyncHandler(async (req, res) => {
  const registrations = await Registration.find({ student: req.user._id })
    .populate({
      path: 'event',
      populate: [
        { path: 'venue', select: 'name building' },
        { path: 'organizer', select: 'name clubName' },
      ],
    })
    .sort({ createdAt: -1 });

  const attendanceSet = new Set(
    (
      await Attendance.find({ student: req.user._id }).select('event')
    ).map((a) => String(a.event))
  );

  const enriched = registrations.map((r) => ({
    ...r.toObject(),
    attended: r.event ? attendanceSet.has(String(r.event._id)) : false,
  }));

  return sendSuccess(res, {
    message: 'Tickets fetched',
    data: enriched,
  });
});

// PATCH /api/registrations/:id/cancel (Student)
const cancelRegistration = asyncHandler(async (req, res) => {
  const reg = await Registration.findById(req.params.id).populate('event');
  if (!reg) throw new ApiError(404, 'Registration not found');

  if (String(reg.student) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to cancel this ticket');
  }

  if (reg.status === 'Cancelled') {
    throw new ApiError(400, 'Registration is already cancelled');
  }

  if (reg.event && reg.event.status === 'Completed') {
    throw new ApiError(400, 'Cannot cancel registration for a completed event');
  }

  const hasAttended = await Attendance.exists({ registration: reg._id });
  if (hasAttended) {
    throw new ApiError(400, 'Cannot cancel registration after attendance has been marked');
  }

  reg.status = 'Cancelled';
  reg.cancelledAt = new Date();
  await reg.save();

  await Event.findOneAndUpdate(
    { _id: reg.event._id, registeredCount: { $gt: 0 } },
    { $inc: { registeredCount: -1 } }
  );

  return sendSuccess(res, {
    message: 'Registration cancelled successfully',
    data: reg,
  });
});

// GET /api/registrations/event/:eventId (Organizer / Admin)
const getEventRegistrations = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.eventId);
  if (!event) throw new ApiError(404, 'Event not found');

  if (
    req.user.role !== 'admin' &&
    String(event.organizer) !== String(req.user._id)
  ) {
    throw new ApiError(403, 'Not authorized to view registrations for this event');
  }

  const registrations = await Registration.find({
    event: event._id,
    status: 'Registered',
  })
    .populate('student', 'name email studentId department phone')
    .sort({ registeredAt: -1 });

  return sendSuccess(res, {
    message: 'Event registrations fetched',
    data: registrations,
  });
});

module.exports = {
  registerForEvent,
  getMyTickets,
  cancelRegistration,
  getEventRegistrations,
};

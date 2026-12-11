const mongoose = require('mongoose');
const Feedback = require('../models/Feedback');
const Attendance = require('../models/Attendance');
const Event = require('../models/Event');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

// POST /api/feedback/:eventId (Attended student only, once per event)
const submitFeedback = asyncHandler(async (req, res) => {
  const { eventId } = req.params;
  const { rating, comment } = req.body;

  const event = await Event.findById(eventId);
  if (!event) throw new ApiError(404, 'Event not found');

  const attended = await Attendance.exists({
    event: eventId,
    student: req.user._id,
  });
  if (!attended) {
    throw new ApiError(403, 'Only students who attended this event can submit feedback');
  }

  const existing = await Feedback.findOne({
    event: eventId,
    student: req.user._id,
  });
  if (existing) {
    throw new ApiError(409, 'You have already submitted feedback for this event');
  }

  const feedback = await Feedback.create({
    event: eventId,
    student: req.user._id,
    rating: Number(rating),
    comment,
  });

  const populated = await Feedback.findById(feedback._id).populate(
    'student',
    'name department'
  );

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Thank you for your feedback!',
    data: populated,
  });
});

// GET /api/feedback/event/:eventId
const getEventFeedback = asyncHandler(async (req, res) => {
  const { eventId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    throw new ApiError(400, 'Invalid event ID');
  }

  const [reviews, summaryAgg] = await Promise.all([
    Feedback.find({ event: eventId })
      .populate('student', 'name department studentId')
      .sort({ createdAt: -1 }),
    Feedback.aggregate([
      { $match: { event: new mongoose.Types.ObjectId(eventId) } },
      {
        $group: {
          _id: '$event',
          averageRating: { $avg: '$rating' },
          totalReviews: { $sum: 1 },
        },
      },
    ]),
  ]);

  const summary = summaryAgg[0]
    ? {
        averageRating: Number(summaryAgg[0].averageRating.toFixed(2)),
        totalReviews: summaryAgg[0].totalReviews,
      }
    : { averageRating: 0, totalReviews: 0 };

  return sendSuccess(res, {
    message: 'Event feedback fetched',
    data: { reviews, summary },
  });
});

// GET /api/feedback/organizer/my (Organizer views feedback across all their events)
const getOrganizerFeedback = asyncHandler(async (req, res) => {
  const myEvents = await Event.find({ organizer: req.user._id }).select('_id title category');
  const eventIds = myEvents.map((e) => e._id);

  const [reviews, perEventStats] = await Promise.all([
    Feedback.find({ event: { $in: eventIds } })
      .populate('event', 'title category startDate')
      .populate('student', 'name department')
      .sort({ createdAt: -1 }),
    Feedback.aggregate([
      { $match: { event: { $in: eventIds } } },
      {
        $group: {
          _id: '$event',
          averageRating: { $avg: '$rating' },
          totalReviews: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: 'events',
          localField: '_id',
          foreignField: '_id',
          as: 'eventDoc',
        },
      },
      { $unwind: '$eventDoc' },
      {
        $project: {
          eventId: '$_id',
          title: '$eventDoc.title',
          category: '$eventDoc.category',
          averageRating: { $round: ['$averageRating', 2] },
          totalReviews: 1,
        },
      },
    ]),
  ]);

  return sendSuccess(res, {
    message: 'Organizer feedback fetched',
    data: { reviews, perEventStats },
  });
});

module.exports = {
  submitFeedback,
  getEventFeedback,
  getOrganizerFeedback,
};

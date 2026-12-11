const mongoose = require('mongoose');

const EVENT_CATEGORIES = [
  'Technical',
  'Cultural',
  'Sports',
  'Workshop',
  'Seminar',
  'Hackathon',
  'Other',
];

const EVENT_STATUSES = ['Draft', 'Pending', 'Approved', 'Rejected', 'Completed'];

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: EVENT_CATEGORIES,
      required: [true, 'Event category is required'],
    },
    bannerImage: {
      type: String,
      default: '',
    },
    startDate: {
      type: Date,
      required: [true, 'Start date/time is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date/time is required'],
    },
    venue: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Venue',
      required: [true, 'Venue is required'],
    },
    capacity: {
      type: Number,
      required: [true, 'Capacity is required'],
      min: [1, 'Capacity must be at least 1'],
    },
    fee: {
      type: Number,
      default: 0,
      min: [0, 'Fee cannot be negative'],
    },
    registrationDeadline: {
      type: Date,
      required: [true, 'Registration deadline is required'],
    },
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    busRoutes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'BusRoute',
      },
    ],
    status: {
      type: String,
      enum: EVENT_STATUSES,
      default: 'Draft',
    },
    adminComment: {
      type: String,
      trim: true,
      default: '',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    registeredCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

eventSchema.index({ status: 1, startDate: 1 });
eventSchema.index({ venue: 1, startDate: 1, endDate: 1 });
eventSchema.index({ organizer: 1, status: 1 });
eventSchema.index({ title: 'text', description: 'text' });

eventSchema.statics.CATEGORIES = EVENT_CATEGORIES;
eventSchema.statics.STATUSES = EVENT_STATUSES;

module.exports = mongoose.model('Event', eventSchema);

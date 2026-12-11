const mongoose = require('mongoose');

const busBookingSchema = new mongoose.Schema(
  {
    route: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BusRoute',
      required: true,
    },
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    boardingStop: {
      type: String,
      required: [true, 'Boarding stop is required'],
      trim: true,
    },
    seatNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    status: {
      type: String,
      enum: ['Reserved', 'Cancelled'],
      default: 'Reserved',
    },
  },
  { timestamps: true }
);

busBookingSchema.index(
  { route: 1, event: 1, student: 1 },
  { unique: true, partialFilterExpression: { status: 'Reserved' } }
);

module.exports = mongoose.model('BusBooking', busBookingSchema);

const Venue = require('../models/Venue');
const Event = require('../models/Event');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

// GET /api/venues
const listVenues = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.activeOnly === 'true') {
    filter.isActive = true;
  }
  const venues = await Venue.find(filter).sort({ name: 1 });
  return sendSuccess(res, { message: 'Venues fetched', data: venues });
});

// POST /api/venues (Admin)
const createVenue = asyncHandler(async (req, res) => {
  const { name, building, capacity, facilities, description, isActive } = req.body;
  const normalizedFacilities = Array.isArray(facilities)
    ? facilities
    : typeof facilities === 'string'
      ? facilities
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

  const venue = await Venue.create({
    name,
    building: building || 'Main Campus',
    capacity: Number(capacity),
    facilities: normalizedFacilities,
    description: description || '',
    isActive: isActive !== undefined ? Boolean(isActive) : true,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Venue created successfully',
    data: venue,
  });
});

// PATCH /api/venues/:id (Admin)
const updateVenue = asyncHandler(async (req, res) => {
  const venue = await Venue.findById(req.params.id);
  if (!venue) throw new ApiError(404, 'Venue not found');

  const { name, building, capacity, facilities, description, isActive } = req.body;
  if (name !== undefined) venue.name = name;
  if (building !== undefined) venue.building = building;
  if (capacity !== undefined) venue.capacity = Number(capacity);
  if (description !== undefined) venue.description = description;
  if (isActive !== undefined) venue.isActive = Boolean(isActive);
  if (facilities !== undefined) {
    venue.facilities = Array.isArray(facilities)
      ? facilities
      : String(facilities)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
  }

  await venue.save();
  return sendSuccess(res, { message: 'Venue updated successfully', data: venue });
});

// DELETE /api/venues/:id (Admin)
const deleteVenue = asyncHandler(async (req, res) => {
  const linkedEvents = await Event.countDocuments({
    venue: req.params.id,
    status: { $in: ['Pending', 'Approved'] },
  });
  if (linkedEvents > 0) {
    throw new ApiError(400, 'Cannot delete venue with active or pending events');
  }

  const venue = await Venue.findByIdAndDelete(req.params.id);
  if (!venue) throw new ApiError(404, 'Venue not found');

  return sendSuccess(res, { message: 'Venue deleted successfully' });
});

// GET /api/venues/availability?venueId=...&startDate=...&endDate=...&excludeEventId=...
const checkAvailability = asyncHandler(async (req, res) => {
  const { venueId, startDate, endDate, excludeEventId } = req.query;
  if (!venueId || !startDate || !endDate) {
    throw new ApiError(400, 'venueId, startDate, and endDate are required');
  }

  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    throw new ApiError(400, 'Invalid date range: endDate must be after startDate');
  }

  const query = {
    venue: venueId,
    status: { $in: ['Pending', 'Approved'] },
    startDate: { $lt: end },
    endDate: { $gt: start },
  };
  if (excludeEventId) {
    query._id = { $ne: excludeEventId };
  }

  const conflicts = await Event.find(query).select('title startDate endDate status');
  return sendSuccess(res, {
    message: conflicts.length ? 'Venue slot has conflicts' : 'Venue slot is available',
    data: { available: conflicts.length === 0, conflicts },
  });
});

module.exports = {
  listVenues,
  createVenue,
  updateVenue,
  deleteVenue,
  checkAvailability,
};

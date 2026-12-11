const Event = require('../models/Event');
const Registration = require('../models/Registration');
const BusRoute = require('../models/BusRoute');
const Accommodation = require('../models/Accommodation');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

// GET /api/analytics/organizer (Organizer)
const getOrganizerAnalytics = asyncHandler(async (req, res) => {
  const eventsStats = await Event.aggregate([
    { $match: { organizer: req.user._id } },
    {
      $lookup: {
        from: 'attendances',
        localField: '_id',
        foreignField: 'event',
        as: 'attendances',
      },
    },
    {
      $lookup: {
        from: 'feedbacks',
        localField: '_id',
        foreignField: 'event',
        as: 'feedbacks',
      },
    },
    {
      $project: {
        title: 1,
        category: 1,
        status: 1,
        startDate: 1,
        capacity: 1,
        registeredCount: 1,
        attendanceCount: { $size: '$attendances' },
        attendanceRate: {
          $cond: [
            { $gt: ['$registeredCount', 0] },
            {
              $round: [
                {
                  $multiply: [
                    { $divide: [{ $size: '$attendances' }, '$registeredCount'] },
                    100,
                  ],
                },
                1,
              ],
            },
            0,
          ],
        },
        averageRating: {
          $cond: [
            { $gt: [{ $size: '$feedbacks' }, 0] },
            { $round: [{ $avg: '$feedbacks.rating' }, 2] },
            0,
          ],
        },
        feedbackCount: { $size: '$feedbacks' },
      },
    },
    { $sort: { startDate: -1 } },
  ]);

  const totalEvents = eventsStats.length;
  const totalRegistrations = eventsStats.reduce((s, e) => s + e.registeredCount, 0);
  const totalAttendances = eventsStats.reduce((s, e) => s + e.attendanceCount, 0);
  const overallAttendanceRate =
    totalRegistrations > 0
      ? Number(((totalAttendances / totalRegistrations) * 100).toFixed(1))
      : 0;

  const ratedEvents = eventsStats.filter((e) => e.feedbackCount > 0);
  const overallAverageRating =
    ratedEvents.length > 0
      ? Number(
          (
            ratedEvents.reduce((s, e) => s + e.averageRating, 0) / ratedEvents.length
          ).toFixed(2)
        )
      : 0;

  return sendSuccess(res, {
    message: 'Organizer analytics fetched',
    data: {
      summary: {
        totalEvents,
        totalRegistrations,
        totalAttendances,
        overallAttendanceRate,
        overallAverageRating,
      },
      events: eventsStats,
    },
  });
});

// GET /api/analytics/admin (Admin)
const getAdminAnalytics = asyncHandler(async (_req, res) => {
  const [
    eventsByStatus,
    registrationsOverTime,
    topEvents,
    busOccupancy,
    roomOccupancy,
    totalRegistrations,
  ] = await Promise.all([
    Event.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { _id: 0, status: '$_id', count: 1 } },
      { $sort: { count: -1 } },
    ]),

    Registration.aggregate([
      { $match: { status: 'Registered' } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$registeredAt' } },
          registrations: { $sum: 1 },
        },
      },
      { $project: { _id: 0, date: '$_id', registrations: 1 } },
      { $sort: { date: 1 } },
    ]),

    Event.aggregate([
      { $match: { status: { $in: ['Approved', 'Completed'] } } },
      { $sort: { registeredCount: -1 } },
      { $limit: 8 },
      {
        $project: {
          title: 1,
          category: 1,
          status: 1,
          registeredCount: 1,
          capacity: 1,
          fillRate: {
            $cond: [
              { $gt: ['$capacity', 0] },
              {
                $round: [
                  { $multiply: [{ $divide: ['$registeredCount', '$capacity'] }, 100] },
                  1,
                ],
              },
              0,
            ],
          },
        },
      },
    ]),

    BusRoute.aggregate([
      {
        $lookup: {
          from: 'busbookings',
          let: { routeId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$route', '$$routeId'] },
                    { $eq: ['$status', 'Reserved'] },
                  ],
                },
              },
            },
          ],
          as: 'activeBookings',
        },
      },
      {
        $project: {
          routeName: 1,
          vehicleNumber: 1,
          totalSeats: 1,
          reservedSeats: { $size: '$activeBookings' },
          occupancyRate: {
            $cond: [
              { $gt: ['$totalSeats', 0] },
              {
                $round: [
                  {
                    $multiply: [
                      { $divide: [{ $size: '$activeBookings' }, '$totalSeats'] },
                      100,
                    ],
                  },
                  1,
                ],
              },
              0,
            ],
          },
        },
      },
      { $sort: { routeName: 1 } },
    ]),

    Accommodation.aggregate([
      {
        $lookup: {
          from: 'accommodationbookings',
          let: { accId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$accommodation', '$$accId'] },
                    { $in: ['$status', ['Pending', 'Confirmed']] },
                  ],
                },
              },
            },
          ],
          as: 'activeBookings',
        },
      },
      {
        $project: {
          name: 1,
          totalCapacity: 1,
          bookedGuests: { $sum: '$activeBookings.guests' },
          occupancyRate: {
            $cond: [
              { $gt: ['$totalCapacity', 0] },
              {
                $round: [
                  {
                    $multiply: [
                      {
                        $divide: [
                          { $sum: '$activeBookings.guests' },
                          '$totalCapacity',
                        ],
                      },
                      100,
                    ],
                  },
                  1,
                ],
              },
              0,
            ],
          },
        },
      },
      { $sort: { name: 1 } },
    ]),

    Registration.countDocuments({ status: 'Registered' }),
  ]);

  const totalEvents = eventsByStatus.reduce((sum, item) => sum + item.count, 0);

  return sendSuccess(res, {
    message: 'Admin analytics fetched',
    data: {
      summary: {
        totalEvents,
        totalRegistrations,
        totalRoutes: busOccupancy.length,
        totalAccommodations: roomOccupancy.length,
      },
      eventsByStatus,
      registrationsOverTime,
      topEvents,
      busOccupancy,
      roomOccupancy,
    },
  });
});

module.exports = {
  getOrganizerAnalytics,
  getAdminAnalytics,
};

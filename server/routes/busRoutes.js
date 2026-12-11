const express = require('express');
const { body, param } = require('express-validator');
const busController = require('../controllers/busController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const validate = require('../middleware/validate');

const router = express.Router();

router.get('/', busController.listBusRoutes);
router.get('/bookings/my', protect, authorize('student'), busController.getMyBusBookings);
router.get(
  '/event/:eventId/availability',
  protect,
  [param('eventId').isMongoId().withMessage('Invalid event ID')],
  validate,
  busController.getRouteAvailabilityForEvent
);

router.post(
  '/',
  protect,
  authorize('admin'),
  [
    body('routeName').trim().notEmpty().withMessage('Route name is required'),
    body('vehicleNumber').trim().notEmpty().withMessage('Vehicle number is required'),
    body('totalSeats').isInt({ min: 1 }).withMessage('Total seats must be at least 1'),
    body('stops').isArray({ min: 1 }).withMessage('At least one stop is required'),
    body('stops.*.name').trim().notEmpty().withMessage('Stop name is required'),
    body('stops.*.timing').trim().notEmpty().withMessage('Stop timing is required'),
  ],
  validate,
  busController.createBusRoute
);

router.patch(
  '/:id',
  protect,
  authorize('admin'),
  [param('id').isMongoId().withMessage('Invalid bus route ID')],
  validate,
  busController.updateBusRoute
);

router.delete(
  '/:id',
  protect,
  authorize('admin'),
  [param('id').isMongoId().withMessage('Invalid bus route ID')],
  validate,
  busController.deleteBusRoute
);

router.post(
  '/:routeId/book',
  protect,
  authorize('student'),
  [
    param('routeId').isMongoId().withMessage('Invalid bus route ID'),
    body('eventId').isMongoId().withMessage('Valid event ID is required'),
    body('boardingStop').trim().notEmpty().withMessage('Boarding stop is required'),
  ],
  validate,
  busController.bookBusSeat
);

router.patch(
  '/bookings/:id/cancel',
  protect,
  authorize('student', 'admin'),
  [param('id').isMongoId().withMessage('Invalid booking ID')],
  validate,
  busController.cancelBusBooking
);

module.exports = router;

const express = require('express');
const { body, param } = require('express-validator');
const accommodationController = require('../controllers/accommodationController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const validate = require('../middleware/validate');

const router = express.Router();

router.get('/', accommodationController.listAccommodations);
router.get('/bookings/my', protect, authorize('student'), accommodationController.getMyBookings);
router.get('/bookings', protect, authorize('admin'), accommodationController.listAllBookings);

router.post(
  '/',
  protect,
  authorize('admin'),
  [
    body('name').trim().notEmpty().withMessage('Accommodation name is required'),
    body('roomTypes').isArray({ min: 1 }).withMessage('At least one room type is required'),
    body('roomTypes.*.type').trim().notEmpty().withMessage('Room type name is required'),
    body('roomTypes.*.capacityPerRoom').isInt({ min: 1 }).withMessage('Room capacity >= 1'),
    body('roomTypes.*.totalRooms').isInt({ min: 1 }).withMessage('Total rooms >= 1'),
    body('roomTypes.*.pricePerNight').isFloat({ min: 0 }).withMessage('Price >= 0'),
  ],
  validate,
  accommodationController.createAccommodation
);

router.patch(
  '/:id',
  protect,
  authorize('admin'),
  [param('id').isMongoId().withMessage('Invalid accommodation ID')],
  validate,
  accommodationController.updateAccommodation
);

router.delete(
  '/:id',
  protect,
  authorize('admin'),
  [param('id').isMongoId().withMessage('Invalid accommodation ID')],
  validate,
  accommodationController.deleteAccommodation
);

router.post(
  '/bookings',
  protect,
  authorize('student'),
  [
    body('accommodationId').isMongoId().withMessage('Valid accommodation ID is required'),
    body('eventId').isMongoId().withMessage('Valid event ID is required'),
    body('roomType').trim().notEmpty().withMessage('Room type is required'),
    body('checkInDate').isISO8601().withMessage('Valid check-in date is required'),
    body('checkOutDate').isISO8601().withMessage('Valid check-out date is required'),
    body('guests').isInt({ min: 1 }).withMessage('Guests must be at least 1'),
  ],
  validate,
  accommodationController.createBooking
);

router.patch(
  '/bookings/:id/status',
  protect,
  authorize('student', 'admin'),
  [
    param('id').isMongoId().withMessage('Invalid booking ID'),
    body('status')
      .isIn(['Pending', 'Confirmed', 'Cancelled'])
      .withMessage('Status must be Pending, Confirmed, or Cancelled'),
  ],
  validate,
  accommodationController.updateBookingStatus
);

module.exports = router;

const express = require('express');
const { body, param } = require('express-validator');
const eventController = require('../controllers/eventController');
const { protect, optionalAuth } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const validate = require('../middleware/validate');
const { uploadBanner } = require('../config/upload');
const Event = require('../models/Event');

const router = express.Router();

router.get('/', optionalAuth, eventController.listEvents);
router.get('/calendar', eventController.getCalendarEvents);
router.get('/pending', protect, authorize('admin'), eventController.listPendingEvents);

router.get(
  '/:id',
  optionalAuth,
  [param('id').isMongoId().withMessage('Invalid event ID')],
  validate,
  eventController.getEventById
);

router.post(
  '/',
  protect,
  authorize('organizer', 'admin'),
  uploadBanner.single('bannerImage'),
  [
    body('title').trim().notEmpty().withMessage('Event title is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('category')
      .isIn(Event.CATEGORIES)
      .withMessage(`Category must be one of: ${Event.CATEGORIES.join(', ')}`),
    body('startDate').isISO8601().withMessage('Valid start date is required'),
    body('endDate').isISO8601().withMessage('Valid end date is required'),
    body('registrationDeadline')
      .isISO8601()
      .withMessage('Valid registration deadline is required'),
    body('venue').isMongoId().withMessage('Valid venue ID is required'),
    body('capacity')
      .isInt({ min: 1 })
      .withMessage('Capacity must be at least 1'),
    body('fee')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Fee cannot be negative'),
  ],
  validate,
  eventController.createEvent
);

router.patch(
  '/:id',
  protect,
  authorize('organizer', 'admin'),
  uploadBanner.single('bannerImage'),
  [
    param('id').isMongoId().withMessage('Invalid event ID'),
    body('category').optional().isIn(Event.CATEGORIES).withMessage('Invalid category'),
    body('startDate').optional().isISO8601().withMessage('Invalid start date'),
    body('endDate').optional().isISO8601().withMessage('Invalid end date'),
    body('registrationDeadline')
      .optional()
      .isISO8601()
      .withMessage('Invalid registration deadline'),
    body('venue').optional().isMongoId().withMessage('Invalid venue ID'),
    body('capacity').optional().isInt({ min: 1 }).withMessage('Invalid capacity'),
    body('fee').optional().isFloat({ min: 0 }).withMessage('Invalid fee'),
  ],
  validate,
  eventController.updateEvent
);

router.patch(
  '/:id/submit',
  protect,
  authorize('organizer', 'admin'),
  [param('id').isMongoId().withMessage('Invalid event ID')],
  validate,
  eventController.submitEvent
);

router.patch(
  '/:id/review',
  protect,
  authorize('admin'),
  [
    param('id').isMongoId().withMessage('Invalid event ID'),
    body('status')
      .isIn(['Approved', 'Rejected'])
      .withMessage('Status must be Approved or Rejected'),
    body('comment').optional().isString(),
  ],
  validate,
  eventController.reviewEvent
);

router.patch(
  '/:id/complete',
  protect,
  authorize('organizer', 'admin'),
  [param('id').isMongoId().withMessage('Invalid event ID')],
  validate,
  eventController.completeEvent
);

module.exports = router;

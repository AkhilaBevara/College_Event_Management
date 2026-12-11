const express = require('express');
const { body, param } = require('express-validator');
const feedbackController = require('../controllers/feedbackController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const validate = require('../middleware/validate');

const router = express.Router();

router.get('/organizer/my', protect, authorize('organizer', 'admin'), feedbackController.getOrganizerFeedback);

router.get(
  '/event/:eventId',
  [param('eventId').isMongoId().withMessage('Invalid event ID')],
  validate,
  feedbackController.getEventFeedback
);

router.post(
  '/:eventId',
  protect,
  authorize('student'),
  [
    param('eventId').isMongoId().withMessage('Invalid event ID'),
    body('rating')
      .isInt({ min: 1, max: 5 })
      .withMessage('Rating must be an integer between 1 and 5'),
    body('comment').trim().notEmpty().withMessage('Comment is required'),
  ],
  validate,
  feedbackController.submitFeedback
);

module.exports = router;

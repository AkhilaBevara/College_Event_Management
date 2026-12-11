const express = require('express');
const { param } = require('express-validator');
const registrationController = require('../controllers/registrationController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const validate = require('../middleware/validate');

const router = express.Router();

router.get('/my', protect, authorize('student'), registrationController.getMyTickets);

router.get(
  '/event/:eventId',
  protect,
  authorize('organizer', 'admin'),
  [param('eventId').isMongoId().withMessage('Invalid event ID')],
  validate,
  registrationController.getEventRegistrations
);

router.post(
  '/:eventId',
  protect,
  authorize('student'),
  [param('eventId').isMongoId().withMessage('Invalid event ID')],
  validate,
  registrationController.registerForEvent
);

router.patch(
  '/:id/cancel',
  protect,
  authorize('student', 'admin'),
  [param('id').isMongoId().withMessage('Invalid registration ID')],
  validate,
  registrationController.cancelRegistration
);

module.exports = router;

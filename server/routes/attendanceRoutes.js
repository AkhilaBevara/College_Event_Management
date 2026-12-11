const express = require('express');
const { body, param } = require('express-validator');
const attendanceController = require('../controllers/attendanceController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const validate = require('../middleware/validate');

const router = express.Router();

router.post(
  '/scan',
  protect,
  authorize('organizer', 'admin'),
  [
    body('qrToken').trim().notEmpty().withMessage('QR token is required'),
    body('eventId').optional().isMongoId().withMessage('Invalid event ID'),
  ],
  validate,
  attendanceController.scanQrAttendance
);

router.get(
  '/event/:eventId',
  protect,
  authorize('organizer', 'admin'),
  [param('eventId').isMongoId().withMessage('Invalid event ID')],
  validate,
  attendanceController.getEventAttendance
);

module.exports = router;

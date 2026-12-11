const express = require('express');
const { body, param } = require('express-validator');
const venueController = require('../controllers/venueController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const validate = require('../middleware/validate');

const router = express.Router();

router.get('/', venueController.listVenues);
router.get('/availability', protect, venueController.checkAvailability);

router.post(
  '/',
  protect,
  authorize('admin'),
  [
    body('name').trim().notEmpty().withMessage('Venue name is required'),
    body('capacity')
      .isInt({ min: 1 })
      .withMessage('Capacity must be a positive integer'),
  ],
  validate,
  venueController.createVenue
);

router.patch(
  '/:id',
  protect,
  authorize('admin'),
  [
    param('id').isMongoId().withMessage('Invalid venue ID'),
    body('capacity')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Capacity must be a positive integer'),
  ],
  validate,
  venueController.updateVenue
);

router.delete(
  '/:id',
  protect,
  authorize('admin'),
  [param('id').isMongoId().withMessage('Invalid venue ID')],
  validate,
  venueController.deleteVenue
);

module.exports = router;

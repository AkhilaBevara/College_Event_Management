const express = require('express');
const analyticsController = require('../controllers/analyticsController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');

const router = express.Router();

router.get(
  '/organizer',
  protect,
  authorize('organizer', 'admin'),
  analyticsController.getOrganizerAnalytics
);

router.get(
  '/admin',
  protect,
  authorize('admin'),
  analyticsController.getAdminAnalytics
);

module.exports = router;

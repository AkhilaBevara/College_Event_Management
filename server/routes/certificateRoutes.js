const express = require('express');
const { param } = require('express-validator');
const certificateController = require('../controllers/certificateController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const validate = require('../middleware/validate');

const router = express.Router();

router.get('/my', protect, authorize('student'), certificateController.getMyCertificates);

router.get(
  '/:id/download',
  protect,
  authorize('student', 'admin'),
  [param('id').isMongoId().withMessage('Invalid certificate ID')],
  validate,
  certificateController.downloadCertificate
);

module.exports = router;
